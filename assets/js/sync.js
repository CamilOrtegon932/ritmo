/* Ritmo — cuenta y sincronización en la nube (Firebase Auth + Firestore).
   - Pantalla de acceso: Google, correo/contraseña, crear cuenta y recuperar contraseña.
   - Cada usuario tiene un documento users/{uid} con todo su estado, sincronizado en vivo. */
'use strict';

const RitmoSync = (() => {
  const cfg = window.RITMO_FIREBASE;
  const SDK = '10.12.2';
  const K = { auth: 'ritmo.auth', uid: 'ritmo.uid', local: 'ritmo.localOnly' };
  let db = null, auth = null, user = null, unsub = null, pushTimer = null;
  let status = 'off'; // off | file | loading | ready | syncing | synced | error
  let lastError = '';
  let gateMode = 'login'; // login | signup | reset
  let gateBusy = false;

  const load = src => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('Sin conexión con el servicio de cuentas.'));
    document.head.appendChild(s);
  });
  const localUpdated = () => (S.meta && S.meta.updatedAt) || 0;
  const isEmpty = st => !st.tasks.length && !st.habits.length;
  const ref = () => db.collection('users').doc(user.uid);
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };

  /* ================= Arranque ================= */
  async function init() {
    if (!cfg || !cfg.apiKey) { status = 'off'; return paint(); }
    if (location.protocol === 'file:') { status = 'file'; return paint(); }
    status = 'loading'; paint();
    // Si no había sesión y no eligió modo local, mostramos el acceso de inmediato
    if (ls(K.auth) !== '1' && ls(K.local) !== '1') showGate();
    try {
      for (const m of ['app', 'auth', 'firestore']) await load(`https://www.gstatic.com/firebasejs/${SDK}/firebase-${m}-compat.js`);
      firebase.initializeApp(cfg);
      auth = firebase.auth();
      auth.languageCode = 'es';
      db = firebase.firestore();
      try { db.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) { /* sin caché offline */ }
      auth.getRedirectResult().catch(e => gateError(e));
      auth.onAuthStateChanged(onUser);
    } catch (e) { fail(e); gateError(e); }
  }

  function fail(e) { status = 'error'; lastError = (e && e.message) || String(e); paint(); }

  function adopt(remoteState) {
    try {
      const d = defaultState();
      const st = JSON.parse(remoteState);
      S = { ...d, ...st, settings: { ...d.settings, ...(st.settings || {}) } };
      localStorage.setItem(STORE_KEY, JSON.stringify(S));
      document.documentElement.dataset.theme = S.settings.theme || 'dark';
      render();
    } catch (e) { fail(e); }
  }
  function resetLocal() {
    S = defaultState();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* noop */ }
    document.documentElement.dataset.theme = S.settings.theme;
    closePeek();
    render();
  }

  async function onUser(u) {
    if (unsub) { unsub(); unsub = null; }
    user = u;
    if (!u) {
      status = 'ready'; paint();
      ls(K.auth, '0');
      if (ls(K.local) !== '1') showGate();
      return;
    }
    // Otra cuenta en este dispositivo: no mezclar sus datos con los de la anterior
    const prev = ls(K.uid);
    if (prev && prev !== u.uid) resetLocal();
    ls(K.uid, u.uid); ls(K.auth, '1'); ls(K.local, null);
    hideGate();
    status = 'syncing'; paint();
    try {
      const snap = await ref().get();
      const remote = snap.exists ? snap.data() : null;
      if (remote && (remote.updatedAt > localUpdated() || isEmpty(S))) adopt(remote.state);
      else await pushNow();
      unsub = ref().onSnapshot(doc => {
        if (doc.metadata.hasPendingWrites || !doc.exists) return;
        const r = doc.data();
        if (r.updatedAt > localUpdated()) adopt(r.state);
      }, fail);
      status = 'synced'; paint();
      toast(`Sesión iniciada · ${u.displayName || u.email}`);
    } catch (e) { fail(e); }
  }

  async function pushNow() {
    if (!user || !db) return;
    S.meta = S.meta || {};
    if (!S.meta.updatedAt) S.meta.updatedAt = Date.now();
    await ref().set({ state: JSON.stringify(S), updatedAt: S.meta.updatedAt, email: user.email || '' });
  }

  /* Lo llama save() en core.js después de cada cambio */
  function push() {
    if (!user) return;
    clearTimeout(pushTimer);
    status = 'syncing'; paint();
    pushTimer = setTimeout(() => pushNow().then(() => { status = 'synced'; paint(); }).catch(fail), 700);
  }

  async function signOut() {
    if (!auth) return;
    clearTimeout(pushTimer);
    try { await pushNow(); } catch (e) { /* se guardó antes */ }
    ls(K.local, null);
    await auth.signOut();
    ls(K.uid, null);
    resetLocal(); // no dejar datos de la cuenta en un equipo compartido
  }

  /* ================= Pantalla de acceso ================= */
  const ERR = {
    'auth/invalid-email': 'Ese correo no es válido.',
    'auth/missing-email': 'Escribe tu correo.',
    'auth/missing-password': 'Escribe tu contraseña.',
    'auth/user-not-found': 'Correo o contraseña incorrectos.',
    'auth/wrong-password': 'Correo o contraseña incorrectos.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/invalid-login-credentials': 'Correo o contraseña incorrectos.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Inicia sesión.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e intenta de nuevo.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu internet e intenta de nuevo.',
    'auth/account-exists-with-different-credential': 'Ese correo ya usa otro método de acceso. Prueba con Google.',
    'auth/unauthorized-domain': 'Este sitio no está autorizado para iniciar sesión.',
    'auth/operation-not-allowed': 'Este método de acceso no está habilitado.'
  };
  const SILENT = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];
  const GOOGLE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6c-.3 1.4-1 2.5-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8.1z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8C3.9 20.5 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.7 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7.1H2.1C1.4 8.6 1 10.2 1 12s.4 3.4 1.1 4.9l3.6-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1C17.5 2.1 15 1 12 1 7.7 1 3.9 3.5 2.1 7.1l3.6 2.8C6.6 7.3 9.1 5.4 12 5.4z"/></svg>';
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

  function gateHTML() {
    const m = gateMode;
    const title = { login: 'Bienvenido de nuevo', signup: 'Crea tu cuenta', reset: 'Recupera tu contraseña' }[m];
    const sub = {
      login: 'Inicia sesión para ver tu agenda, tablero y hábitos en todos tus dispositivos.',
      signup: 'Un solo lugar para tu día. Tus datos se sincronizan entre tu PC y tu móvil.',
      reset: 'Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.'
    }[m];
    return `
    <div class="gate-glow" aria-hidden="true"></div>
    <div class="gate-wrap">
      <section class="gate-hero" aria-hidden="true">
        <div class="gate-logo">${BRAND_SVG}<span>ritmo</span></div>
        <h2>Tu ritmo, en<br>todos tus dispositivos</h2>
        <ul class="gate-points">
          <li><i class="c-orange"></i><div><b>Hoy, de un vistazo</b><span>Lo que toca ahora, lo que sigue y lo pendiente.</span></div></li>
          <li><i class="c-blue"></i><div><b>Calendario y tablero</b><span>Tareas con hora, notas, enlaces y estados.</span></div></li>
          <li><i class="c-green"></i><div><b>Hábitos que se sostienen</b><span>Una falla no rompe la línea; dos seguidas sí.</span></div></li>
        </ul>
      </section>
      <section class="gate-card" role="dialog" aria-modal="true" aria-labelledby="gateTitle">
        <div class="gate-logo gate-logo-sm">${BRAND_SVG}<span>ritmo</span></div>
        <h1 id="gateTitle">${title}</h1>
        <p class="gate-sub">${sub}</p>
        ${m !== 'reset' ? `<button type="button" class="gate-google" data-g="google" ${gateBusy ? 'disabled' : ''}>${GOOGLE_SVG}<span>Continuar con Google</span></button>
        <div class="gate-or"><span>o con tu correo</span></div>` : ''}
        <form class="gate-form" data-g-form novalidate>
          ${m === 'signup' ? `<label class="gate-field"><span>Nombre</span><input name="name" autocomplete="name" placeholder="Cómo quieres que te llamemos" maxlength="60"></label>` : ''}
          <label class="gate-field"><span>Correo electrónico</span><input name="email" type="email" autocomplete="email" inputmode="email" placeholder="tu@correo.com" required></label>
          ${m !== 'reset' ? `<label class="gate-field"><span class="gate-row-lbl">Contraseña${m === 'login' ? '<button type="button" class="gate-link" data-g="to-reset">¿La olvidaste?</button>' : ''}</span>
            <span class="gate-pass"><input name="password" type="password" autocomplete="${m === 'signup' ? 'new-password' : 'current-password'}" placeholder="${m === 'signup' ? 'Mínimo 6 caracteres' : 'Tu contraseña'}" required minlength="6"><button type="button" class="gate-eye" data-g="eye" aria-label="Mostrar contraseña">${EYE}</button></span></label>` : ''}
          <div class="gate-msg" role="alert" aria-live="assertive"></div>
          <button class="gate-submit" ${gateBusy ? 'disabled' : ''}>${gateBusy ? '<i class="gate-spin"></i>' : ''}${{ login: 'Iniciar sesión', signup: 'Crear cuenta', reset: 'Enviar enlace' }[m]}</button>
        </form>
        <p class="gate-switch">${m === 'login' ? '¿No tienes cuenta? <button type="button" class="gate-link" data-g="to-signup">Crear una gratis</button>'
          : m === 'signup' ? '¿Ya tienes cuenta? <button type="button" class="gate-link" data-g="to-login">Inicia sesión</button>'
          : '<button type="button" class="gate-link" data-g="to-login">← Volver a iniciar sesión</button>'}</p>
        <div class="gate-foot">
          <span>${icon('lock')}Tus datos son privados: solo tú puedes verlos.</span>
          <button type="button" class="gate-link gate-local" data-g="local">Usar sin cuenta en este dispositivo</button>
        </div>
      </section>
    </div>`;
  }

  function gateEl() {
    let g = $('#gate');
    if (!g) {
      g = document.createElement('div');
      g.id = 'gate';
      g.className = 'gate';
      document.body.appendChild(g);
      g.addEventListener('click', onGateClick);
      g.addEventListener('submit', onGateSubmit);
    }
    return g;
  }
  function showGate(mode) {
    if (mode) gateMode = mode;
    const g = gateEl();
    const keep = $('[name="email"]', g) ? $('[name="email"]', g).value : '';
    g.innerHTML = gateHTML();
    if (keep && $('[name="email"]', g)) $('[name="email"]', g).value = keep;
    g.hidden = false;
    document.documentElement.classList.add('gated');
    $('.app') && ($('.app').inert = true);
    setTimeout(() => { const f = $(gateMode === 'signup' ? '[name="name"]' : '[name="email"]', g); if (f && innerWidth > 640) f.focus(); }, 60);
  }
  function hideGate() {
    const g = $('#gate');
    if (g) { g.hidden = true; g.innerHTML = ''; }
    document.documentElement.classList.remove('gated');
    $('.app') && ($('.app').inert = false);
    gateBusy = false;
  }
  function gateMsg(text, ok) {
    const box = $('#gate .gate-msg');
    if (!box) return;
    box.textContent = text || '';
    box.classList.toggle('is-ok', !!ok);
  }
  function gateError(e) {
    const code = e && e.code;
    if (SILENT.includes(code)) return;
    gateMsg(ERR[code] || (e && e.message && !code ? e.message : 'No se pudo completar. Intenta de nuevo.'));
  }
  function busy(on) {
    gateBusy = on;
    $$('#gate button').forEach(b => { if (!b.dataset.g || b.dataset.g === 'google') b.disabled = on; });
    const sub = $('#gate .gate-submit');
    if (sub) sub.classList.toggle('is-busy', on);
  }

  async function onGateClick(e) {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    const a = b.dataset.g;
    if (a === 'eye') {
      const inp = b.previousElementSibling;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
      b.classList.toggle('is-on', show);
      return;
    }
    if (a === 'to-login') return showGate('login');
    if (a === 'to-signup') return showGate('signup');
    if (a === 'to-reset') return showGate('reset');
    if (a === 'local') { ls(K.local, '1'); hideGate(); toast('Usando Ritmo sin cuenta. Puedes iniciar sesión cuando quieras desde Ajustes.'); return; }
    if (a === 'google') {
      if (!auth) return gateMsg('Conectando… intenta en un momento.');
      gateMsg(''); busy(true);
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try { await auth.signInWithPopup(provider); }
      catch (err) {
        if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
          try { await auth.signInWithRedirect(provider); return; } catch (e2) { gateError(e2); }
        } else gateError(err);
      } finally { busy(false); }
    }
  }

  async function onGateSubmit(e) {
    e.preventDefault();
    if (!auth) return gateMsg('Conectando… intenta en un momento.');
    const f = e.target;
    const email = (f.email.value || '').trim();
    const pass = f.password ? f.password.value : '';
    gateMsg('');
    if (!email) return gateError({ code: 'auth/missing-email' });
    if (gateMode !== 'reset' && !pass) return gateError({ code: 'auth/missing-password' });
    busy(true);
    try {
      if (gateMode === 'login') await auth.signInWithEmailAndPassword(email, pass);
      else if (gateMode === 'signup') {
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        const name = (f.name.value || '').trim();
        if (name) { await cred.user.updateProfile({ displayName: name }); paint(); }
      } else {
        await auth.sendPasswordResetEmail(email);
        gateMsg('Listo. Revisa tu correo (y la carpeta de spam) para crear una contraseña nueva.', true);
      }
    } catch (err) { gateError(err); }
    finally { busy(false); }
  }

  /* ================= Cuenta en la barra lateral y Ajustes ================= */
  function avatar() {
    const name = user.displayName || user.email || '?';
    return user.photoURL
      ? `<img class="acct-av" src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">`
      : `<span class="acct-av">${esc(name.trim().charAt(0).toUpperCase())}</span>`;
  }
  function html() {
    switch (status) {
      case 'off': return `<span class="sync-note">Sincronización en la nube sin configurar.</span>`;
      case 'file': return `<span class="sync-note">Para iniciar sesión, abre Ritmo desde su enlace publicado.</span>`;
      case 'loading': return `<span class="sync-note">Conectando…</span>`;
      case 'ready': return `<button type="button" class="btn btn-sm btn-primary sync-btn" data-sync="in">Iniciar sesión</button><span class="sync-note sync-hint">Sincroniza tu agenda entre tu PC y tu móvil.</span>`;
      case 'syncing':
      case 'synced': return `<div class="acct">${avatar()}<div class="acct-t"><b>${esc(user.displayName || 'Mi cuenta')}</b><span>${esc(user.email || '')}</span></div></div>
        <span class="sync-note"><i class="sync-dot ${status === 'syncing' ? 'is-busy' : ''}"></i>${status === 'syncing' ? 'Sincronizando…' : 'Sincronizado'}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-sync="out">Cerrar sesión</button>`;
      case 'error': return `<span class="sync-note sync-err">No se pudo sincronizar: ${esc(lastError)}</span>${user ? '' : '<button type="button" class="btn btn-sm" data-sync="in">Iniciar sesión</button>'}`;
    }
    return '';
  }
  function paint() { $$('[data-sync-slot]').forEach(el => { el.dataset.status = status; el.innerHTML = html(); }); }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sync]');
    if (!b) return;
    if (b.dataset.sync === 'in') showGate('login'); else signOut();
  });

  return { init, push, paint, showGate };
})();
