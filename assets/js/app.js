/* Ritmo — arranque, navegación, render y eventos globales */
'use strict';

const VIEWS = { hoy: viewToday, calendario: viewCalendar, tablero: viewBoard, habitos: viewHabits, ajustes: viewSettings };
const AFTER = { hoy: afterToday, calendario: afterCalendar, tablero: afterBoard };
const TITLES = { hoy: 'Hoy', calendario: 'Calendario', tablero: 'Tablero', habitos: 'Hábitos', ajustes: 'Ajustes' };
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD = IS_MAC ? '⌘' : 'Ctrl';

function go(view) {
  if (location.hash !== '#/' + view) location.hash = '#/' + view;
  else { ui.view = view; render(); }
}
function routeFromHash() {
  const v = (location.hash.match(/^#\/(\w+)/) || [])[1];
  ui.view = VIEWS[v] ? v : 'hoy';
}

/* ---------- Render ---------- */
function renderShell() {
  $('#rail').innerHTML = `
    <a class="brand" href="#/hoy" aria-label="Ritmo, ir a Hoy">${BRAND_SVG}Ritmo</a>
    <button class="rail-search" type="button" data-a="palette">${icon('search')}<span>Buscar o crear…</span><kbd>${MOD} K</kbd></button>
    <ol class="route" id="nav"></ol>
    <div class="rail-foot">
      <a class="rail-link" href="#/ajustes" id="navSettings">${icon('settings')}Ajustes</a>
      <button class="rail-link" type="button" data-a="help">${icon('keyboard')}Atajos<kbd>?</kbd></button>
      <button class="rail-link" type="button" id="installBtn" hidden>${icon('arrowUpRight')}Instalar app</button>
      <div class="rail-sync" data-sync-slot></div>
    </div>`;
  $('#mtop').innerHTML = `<a class="brand" href="#/hoy" aria-label="Ritmo, ir a Hoy">${BRAND_SVG}Ritmo</a>
    <div class="toolbar"><button type="button" class="btn btn-sm btn-icon" data-a="palette" aria-label="Buscar o crear">${icon('search')}</button><a class="btn btn-sm btn-icon" href="#/ajustes" aria-label="Ajustes">${icon('settings')}</a></div>`;
}
function renderNav() {
  const t = todayS();
  const hp = dayHabitProgress(t);
  const counts = { hoy: tasksOn(t).filter(x => !isDone(x)).length, habitos: hp.total - hp.done };
  $('#nav').innerHTML = VIEW_LIST.map(v => `<li><a class="stop c-${v.color}" href="#/${v.id}" ${ui.view === v.id ? 'aria-current="page"' : ''}><span class="stop-dot"></span>${icon(v.icon)}<span>${v.name}</span>${counts[v.id] ? `<span class="stop-count" aria-label="${counts[v.id]} pendientes">${counts[v.id]}</span>` : ''}</a></li>`).join('');
  const st = $('#navSettings');
  if (ui.view === 'ajustes') st.setAttribute('aria-current', 'page'); else st.removeAttribute('aria-current');
}
function renderMain() {
  const main = $('#main');
  document.body.dataset.view = ui.view;
  main.innerHTML = VIEWS[ui.view]();
  if (AFTER[ui.view]) AFTER[ui.view]();
  document.title = `${TITLES[ui.view]} · Ritmo`;
  if (typeof RitmoSync !== 'undefined') RitmoSync.paint();
}
function render() {
  renderNav();
  renderMain();
  if (ui.peek && ui.peek.kind !== 'habit-edit') {
    const a = document.activeElement;
    const typingInPeek = a && $('#peek').contains(a) && a.matches('input, textarea, select');
    if (!typingInPeek) renderPeek();
  }
}
function updateNowLine() {
  const top = nowMin() / 60 * HOUR + 'px';
  const nl = $('.now-line'), tag = $('.now-tag');
  if (nl) nl.style.top = top;
  if (tag) { tag.style.top = top; tag.textContent = fmtTime(fromMin(nowMin())); }
}

/* ---------- Acciones ---------- */
function newTaskShortcut() {
  closePop();
  if (ui.view === 'hoy') { const c = $('#capture'); if (c) { c.focus(); return; } }
  if (ui.view === 'tablero') { ui.composer = S.statuses[0].id; renderMain(); return; }
  if (ui.view === 'calendario') {
    const date = ui.calMode === 'month' && ui.cur.slice(0, 7) === todayS().slice(0, 7) ? todayS() : ui.cur;
    openQuickCreate($('.cal-tools .btn-primary'), { date });
    return;
  }
  go('hoy');
  setTimeout(() => { const c = $('#capture'); if (c) c.focus(); }, 30);
}
function flashTask(t) {
  ui.flash = t.id;
  setTimeout(() => { if (ui.flash === t.id) ui.flash = null; }, 600);
}
function taskMenu(anchor, t) {
  const items = [
    { icon: 'arrowUpRight', label: 'Abrir', fn: () => openTask(t.id) },
    { icon: 'check', label: isDone(t) ? 'Marcar como pendiente' : 'Marcar como hecha', fn: () => { toggleDone(t); if (isDone(t)) flashTask(t); render(); } },
    'sep',
    ...S.statuses.filter(s => s.id !== t.status).map(s => ({ icon: 'status', label: `Mover a ${s.name}`, fn: () => { if (!isDone(t)) t.prevStatus = t.status; updateTask(t, { status: s.id }); render(); } })),
    'sep',
    { icon: 'today', label: 'Para hoy', fn: () => { updateTask(t, { date: todayS() }); render(); } },
    { icon: 'calendar', label: 'Para mañana', fn: () => { updateTask(t, { date: addDaysS(todayS(), 1) }); render(); } },
    { icon: 'copy', label: 'Duplicar', fn: () => { duplicateTask(t); render(); } },
    { icon: 'trash', label: 'Eliminar', danger: true, fn: () => { if (ui.peek && ui.peek.id === t.id) closePeek(); deleteTask(t); render(); } }
  ];
  openMenu(anchor, items);
}

function onClick(e) {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const a = el.dataset.a, id = el.dataset.id;
  switch (a) {
    /* tareas */
    case 'task-open': if (!el.closest('.is-dragging')) openTask(id, el.dataset.occ); break;
    case 'task-toggle': {
      const t = taskById(id); if (!t) break;
      if (el.dataset.occ && isRepeat(t)) {
        const d = el.dataset.occ, nowDone = toggleOcc(t, d);
        if (nowDone) { flashTask(t); toast(`«${t.title}» hecha · ${fmtRel(d).toLowerCase()}`, { label: 'Deshacer', fn: () => { toggleOcc(t, d); render(); } }); }
        render();
        break;
      }
      toggleDone(t);
      if (isDone(t)) { flashTask(t); toast(`«${t.title || 'Sin título'}» hecha`, { label: 'Deshacer', fn: () => { toggleDone(t); render(); } }); }
      render();
      break;
    }
    case 'to-today': { const t = taskById(id); const prev = t.date; updateTask(t, { date: todayS() }); render(); toast('Movida a hoy', { label: 'Deshacer', fn: () => { updateTask(t, { date: prev }); render(); } }); break; }
    case 'overdue-all': {
      const list = S.tasks.filter(isOverdue), prev = list.map(t => [t, t.date]);
      list.forEach(t => updateTask(t, { date: todayS() }));
      render();
      toast(`${plural(list.length, 'tarea movida', 'tareas movidas')} a hoy`, { label: 'Deshacer', fn: () => { prev.forEach(([t, d]) => updateTask(t, { date: d })); render(); } });
      break;
    }
    case 'fresh-dismiss': S.settings.freshSeen = todayS(); save(); render(); break;
    case 'mday': ui.mday = el.dataset.date; renderMain(); break;
    case 'm-new': openQuickCreate(el, { date: ui.mday || todayS() }); break;
    case 'm-late': ui.board.when = 'overdue'; go('tablero'); break;
    case 'late-done':
    case 'late-tomorrow': {
      const t = todayS(), nm = nowMin();
      const late = S.tasks.filter(x => x.date === t && x.start && !isDone(x) && toMin(endOf(x)) <= nm);
      const prev = late.map(x => [x, { status: x.status, date: x.date }]);
      late.forEach(x => (a === 'late-done' ? updateTask(x, { prevStatus: x.status, status: firstStatus('done').id }) : updateTask(x, { date: addDaysS(t, 1) })));
      render();
      toast(a === 'late-done' ? `${plural(late.length, 'bloque marcado', 'bloques marcados')} como hecho${late.length === 1 ? '' : 's'}` : `${plural(late.length, 'bloque pasado', 'bloques pasados')} a mañana`, { label: 'Deshacer', fn: () => { prev.forEach(([x, p]) => updateTask(x, p)); render(); } });
      break;
    }
    /* panel lateral */
    case 'peek-close': closePeek(); break;
    case 'pick-until': {
      const t = taskById(ui.peek.id);
      openDatePicker(el, t.repeat.until, d => { updateTask(t, { repeat: { ...t.repeat, until: d } }); renderPeek(); renderMain(); });
      break;
    }
    case 'skip-occ': {
      const t = taskById(ui.peek.id), d = ui.peek.occ;
      t.skipDates = t.skipDates || {}; t.skipDates[d] = 1; updateTask(t, {});
      closePeek(); render();
      toast(`Quitada solo del ${fmtRel(d).toLowerCase()}`, { label: 'Deshacer', fn: () => { delete t.skipDates[d]; updateTask(t, {}); render(); } });
      break;
    }
    case 'peek-done': {
      const t0 = taskById(ui.peek.id);
      if (isRepeat(t0) && ui.peek.occ) { if (toggleOcc(t0, ui.peek.occ)) flashTask(t0); renderPeek(); renderMain(); renderNav(); break; }
    }
    // falls through
    case 'peek-done-series': { const t = taskById(ui.peek.id); toggleDone(t); if (isDone(t)) flashTask(t); renderPeek(); renderMain(); renderNav(); break; }
    case 'peek-dup': { const t = duplicateTask(taskById(ui.peek.id)); render(); openTask(t.id); toast('Tarea duplicada'); break; }
    case 'peek-del': { const t = taskById(ui.peek.id); closePeek(); deleteTask(t); render(); break; }
    case 'pick-date': {
      const t = taskById(ui.peek.id);
      openDatePicker(el, t.date, d => { updateTask(t, { date: d }); renderPeek(); renderMain(); renderNav(); });
      break;
    }
    case 'task-clear': { const t = taskById(ui.peek.id); updateTask(t, el.dataset.k === 'date' ? { date: '' } : { start: '', end: '' }); renderPeek(); renderMain(); break; }
    case 'link-del': { const t = taskById(ui.peek.id); t.links.splice(Number(el.dataset.i), 1); updateTask(t, {}); renderPeek(); renderMain(); break; }
    case 'cl-toggle': { const t = taskById(ui.peek.id); const c = t.checklist[Number(el.dataset.i)]; c.done = !c.done; updateTask(t, {}); renderPeek(); renderMain(); break; }
    case 'cl-del': { const t = taskById(ui.peek.id); t.checklist.splice(Number(el.dataset.i), 1); updateTask(t, {}); renderPeek(); renderMain(); break; }
    /* calendario */
    case 'cal-mode': setCalMode(el.dataset.v); break;
    case 'cal-today': ui.cur = todayS(); ui.tgScroll = null; render(); break;
    case 'cal-nav': calNav(Number(el.dataset.v)); break;
    case 'cal-new': newTaskShortcut(); break;
    case 'goday': ui.cur = el.dataset.date; ui.calMode = 'day'; ui.tgScroll = null; if (ui.view !== 'calendario') go('calendario'); else render(); break;
    case 'cell': openQuickCreate(el.closest('.cell') || el, { date: el.dataset.date, side: 'right' }); break;
    case 'ad-cell': openQuickCreate(el, { date: el.dataset.date }); break;
    /* tablero */
    case 'density': S.settings.density = el.dataset.v; save(); renderMain(); break;
    case 'board-new': ui.composer = S.statuses[0].id; renderMain(); break;
    case 'bwhen': ui.board.when = el.dataset.v; renderMain(); break;
    case 'bclear': ui.board = { ...ui.board, q: '', label: '', prio: '', when: 'all' }; renderMain(); break;
    case 'composer-open': ui.composer = id; renderMain(); break;
    case 'composer-close': ui.composer = null; renderMain(); break;
    case 'col-collapse': S.settings.collapsed[id] = true; save(); renderMain(); break;
    case 'col-expand': delete S.settings.collapsed[id]; save(); renderMain(); break;
    case 'show-archived': ui.board.showArchived = !ui.board.showArchived; renderMain(); break;
    /* hábitos */
    case 'h-toggle': { const h = habitById(id), d = el.dataset.date; if (hToggle(h, d)) flashHabit(h, d); else render(); break; }
    case 'h-inc': { const h = habitById(id), t = todayS(), e2 = hEntry(h, t); const n = Math.min(999, ((e2 && e2.n) || 0) + 1); hSet(h, t, { n }); if (n === h.target) flashHabit(h, t); else render(); break; }
    case 'h-dec': { const h = habitById(id), t = todayS(), e2 = hEntry(h, t); const n = Math.max(0, ((e2 && e2.n) || 0) - 1); hSet(h, t, n ? { n } : null); render(); break; }
    case 'h-menu': habitMenu(el, habitById(id), el.dataset.date); break;
    case 'h-open': openHabit(id); break;
    case 'h-new': openHabitEditor(); break;
    case 'h-tpl': openHabitEditor(null, Number(el.dataset.i)); break;
    case 'h-edit': openHabitEditor(id); break;
    case 'h-archive': {
      const h = habitById(id); h.archived = !h.archived; save(); render(); renderPeek();
      toast(h.archived ? 'Hábito archivado. Su historial se conserva.' : 'Hábito restaurado');
      break;
    }
    case 'h-delete': {
      const h = habitById(id), logs = {};
      Object.entries(S.hlogs).forEach(([d, l]) => { if (l[h.id]) { logs[d] = l[h.id]; delete l[h.id]; if (!Object.keys(l).length) delete S.hlogs[d]; } });
      S.habits = S.habits.filter(x => x !== h);
      save(); closePeek(); render();
      toast(`«${h.name}» eliminado`, { label: 'Deshacer', fn: () => { S.habits.push(h); Object.entries(logs).forEach(([d, v]) => { (S.hlogs[d] = S.hlogs[d] || {})[h.id] = v; }); save(); render(); } });
      break;
    }
    case 'hweek': { const v = Number(el.dataset.v); ui.hEnd = v === 0 ? todayS() : addDaysS(ui.hEnd, 7 * v); if (ui.hEnd > todayS()) ui.hEnd = todayS(); render(); break; }
    /* shell */
    case 'palette': openPalette(); break;
    case 'help': openHelp(); break;
    default: settingsAction(a, el);
  }
}

function onKey(e) {
  const k = e.key, key = (k || '').toLowerCase();
  if ((e.ctrlKey || e.metaKey) && key === 'k') {
    e.preventDefault();
    const p = $('#palette');
    if (p.open) p.close(); else openPalette();
    return;
  }
  if (k === 'Escape') {
    if (popState) { e.preventDefault(); closePop(); return; }
    if ($('#palette').open || $('#help').open) return;
    if (ui.peek) { e.preventDefault(); closePeek(); return; }
    if (ui.composer) { ui.composer = null; renderMain(); }
    return;
  }
  if ((k === 'Enter' || k === ' ') && e.target.matches && e.target.matches('.ev, [role="button"][data-a], article[data-card]')) {
    e.preventDefault();
    if (e.target.matches('.ev')) openTask(e.target.dataset.ev); else e.target.click();
    return;
  }
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ($('#palette').open || $('#help').open) return;
  if (onKey.g) {
    onKey.g = false;
    const map = { h: 'hoy', c: 'calendario', t: 'tablero', b: 'habitos', a: 'ajustes' };
    if (map[key]) { e.preventDefault(); go(map[key]); }
    return;
  }
  if (key === 'g') { onKey.g = true; clearTimeout(onKey.gt); onKey.gt = setTimeout(() => { onKey.g = false; }, 1200); return; }
  if (k === '?') { e.preventDefault(); openHelp(); return; }
  if (key === 'n') { e.preventDefault(); newTaskShortcut(); return; }
  if (k === '/') { e.preventDefault(); const s = $('#boardSearch'); if (s) s.focus(); else openPalette(); return; }
  if (ui.view === 'calendario' && !popState) {
    if (key === 't') { ui.cur = todayS(); ui.tgScroll = null; render(); }
    else if (key === 'j' || k === 'ArrowRight') calNav(1);
    else if (key === 'k' || k === 'ArrowLeft') calNav(-1);
    else if (key === 'd') setCalMode('day');
    else if (key === 'w') setCalMode('week');
    else if (key === 'm') setCalMode('month');
    else if (key === 'c') { e.preventDefault(); newTaskShortcut(); }
  }
}

function onContext(e) {
  const pt = { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY };
  const hs = e.target.closest('[data-a="h-toggle"]');
  if (hs) { if (!hs.disabled) { e.preventDefault(); habitMenu(pt, habitById(hs.dataset.id), hs.dataset.date); } return; }
  const holder = e.target.closest('[data-card], .pill, .ev, .rstop, .unt, .mini');
  if (!holder) return;
  const ref = holder.dataset.card || holder.dataset.ev || (holder.matches('.pill') ? holder.dataset.id : ($('[data-a="task-open"]', holder) || {}).dataset?.id);
  const t = ref && taskById(ref);
  if (!t) return;
  e.preventDefault();
  taskMenu(pt, t);
}

/* ---------- Arranque ---------- */
function init() {
  document.documentElement.dataset.theme = S.settings.theme || 'system';
  if (!S.settings.collapsed) S.settings.collapsed = {};
  routeFromHash();
  renderShell();
  bindPeek();
  bindHabitEditor();
  bindPillDnD($('#main'));
  bindSettingsInputs($('#main'));
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  document.addEventListener('contextmenu', onContext);
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.dataset.form === 'capture') { e.preventDefault(); submitCapture(f); }
    if (f.dataset.form === 'composer') { e.preventDefault(); submitComposer(f); }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset && el.dataset.bf) { ui.board[el.dataset.bf] = el.value; renderMain(); }
  });
  ['palette', 'help'].forEach(id => $('#' + id).addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); }));
  window.addEventListener('hashchange', () => {
    routeFromHash();
    closePop();
    ui.composer = null;
    ui.tgScroll = null;
    render();
    $('#main').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  // Al cruzar el tamaño de celular, cambia el diseño de Hoy
  let wasPhone = isPhone();
  const onBp = () => { if (isPhone() !== wasPhone) { wasPhone = isPhone(); renderMain(); } };
  addEventListener('resize', onBp);
  matchMedia('(max-width: 640px)').addEventListener('change', onBp);
  let lastDay = todayS();
  setInterval(() => {
    if (document.hidden) return;
    if (lastDay !== todayS()) { lastDay = todayS(); ui.hEnd = lastDay; render(); return; }
    const a = document.activeElement;
    const busy = popState || $('#palette').open || (a && a.closest && a.closest('input, textarea, select')) || dragId || cardDrag;
    if (busy || ui.view !== 'hoy') { updateNowLine(); return; }
    renderMain();
  }, 30000);
  render();
  if (typeof RitmoSync !== 'undefined') RitmoSync.init();
  // Instalación como app (PWA): el navegador avisa cuando se puede instalar
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('#installBtn').hidden = false; });
  window.addEventListener('appinstalled', () => { $('#installBtn').hidden = true; toast('Ritmo quedó instalada en tu equipo'); });
  $('#installBtn').addEventListener('click', async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice;
    installEvt = null;
    $('#installBtn').hidden = true;
  });
}
init();
