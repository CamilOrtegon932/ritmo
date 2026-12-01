/* Ritmo — sincronización en la nube con Firebase (Auth con Google + Firestore).
   Cada usuario tiene un documento users/{uid} con todo su estado. */
'use strict';

const RitmoSync = (() => {
  const cfg = window.RITMO_FIREBASE;
  const SDK = '10.12.2';
  let db = null, auth = null, user = null, unsub = null, pushTimer = null;
  let status = 'off'; // off | file | loading | ready | syncing | synced | error
  let lastError = '';

  const load = src => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar ' + src));
    document.head.appendChild(s);
  });
  const localUpdated = () => (S.meta && S.meta.updatedAt) || 0;
  const isEmpty = st => !st.tasks.length && !st.habits.length;
  const ref = () => db.collection('users').doc(user.uid);

  async function init() {
    if (!cfg || !cfg.apiKey) { status = 'off'; return paint(); }
    if (location.protocol === 'file:') { status = 'file'; return paint(); }
    status = 'loading'; paint();
    try {
      for (const m of ['app', 'auth', 'firestore']) await load(`https://www.gstatic.com/firebasejs/${SDK}/firebase-${m}-compat.js`);
      firebase.initializeApp(cfg);
      auth = firebase.auth();
      db = firebase.firestore();
      auth.onAuthStateChanged(onUser);
    } catch (e) { fail(e); }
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

  async function onUser(u) {
    if (unsub) { unsub(); unsub = null; }
    user = u;
    if (!u) { status = 'ready'; return paint(); }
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

  function signIn() {
    if (!auth) return;
    auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(fail);
  }
  function signOut() { if (auth) auth.signOut(); }

  function html() {
    const name = user ? esc(user.displayName || user.email || 'tu cuenta') : '';
    switch (status) {
      case 'off': return `<span class="sync-note">Sincronización en la nube sin configurar. Pega tu configuración de Firebase en <code>assets/js/firebase-config.js</code>.</span>`;
      case 'file': return `<span class="sync-note">Para sincronizar, abre Ritmo desde su enlace publicado (no desde el archivo).</span>`;
      case 'loading': return `<span class="sync-note">Conectando…</span>`;
      case 'ready': return `<button type="button" class="btn btn-sm sync-btn" data-sync="in">${icon('people')}Iniciar sesión con Google</button><span class="sync-note sync-hint">Guarda tus datos en la nube y úsalos en cualquier dispositivo.</span>`;
      case 'syncing': return `<span class="sync-note"><i class="sync-dot is-busy"></i>Sincronizando… · ${name}</span>`;
      case 'synced': return `<span class="sync-note"><i class="sync-dot"></i>Sincronizado · ${name}</span><button type="button" class="btn btn-ghost btn-sm" data-sync="out">Cerrar sesión</button>`;
      case 'error': return `<span class="sync-note sync-err">No se pudo sincronizar: ${esc(lastError)}</span>${user ? '' : '<button type="button" class="btn btn-sm" data-sync="in">Reintentar</button>'}`;
    }
    return '';
  }
  function paint() { $$('[data-sync-slot]').forEach(el => { el.dataset.status = status; el.innerHTML = html(); }); }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sync]');
    if (!b) return;
    if (b.dataset.sync === 'in') signIn(); else signOut();
  });

  return { init, push, paint };
})();
