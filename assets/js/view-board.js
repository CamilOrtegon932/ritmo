/* Ritmo — Tablero de estados (Trello + Taiga) */
'use strict';

const ARCHIVE_DAYS = 14;

function boardFiltered() {
  const f = ui.board, t = todayS(), we = addDaysS(weekStartS(t), 6), nq = norm(f.q.trim());
  return S.tasks.filter(x => {
    if (isRepeat(x)) return false; // las rutinas que se repiten viven en Hoy y el Calendario
    if (nq && !norm(x.title).includes(nq) && !norm(x.notes).includes(nq)) return false;
    if (f.label && !(x.labels || []).includes(f.label)) return false;
    if (f.prio !== '' && x.priority !== Number(f.prio)) return false;
    if (f.when === 'today' && x.date !== t) return false;
    if (f.when === 'week' && !(x.date && x.date >= weekStartS(t) && x.date <= we)) return false;
    if (f.when === 'overdue' && !isOverdue(x)) return false;
    if (f.when === 'nodate' && x.date) return false;
    return true;
  });
}
const isArchived = x => isDone(x) && x.completedAt && Date.now() - x.completedAt > ARCHIVE_DAYS * 864e5;

function viewBoard() {
  const f = ui.board;
  const tasks = boardFiltered();
  const compact = S.settings.density === 'compact';
  const filtered = f.q || f.label || f.prio !== '' || f.when !== 'all';
  const whens = [['all', 'Todas'], ['today', 'Hoy'], ['week', 'Esta semana'], ['overdue', 'Vencidas'], ['nodate', 'Sin fecha']];
  const cols = S.statuses.map(st => {
    const all = tasks.filter(x => x.status === st.id).sort(byOrder);
    const archived = st.group === 'done' && !f.showArchived ? all.filter(isArchived) : [];
    const items = all.filter(x => !archived.includes(x));
    const collapsed = !!(S.settings.collapsed || {})[st.id];
    const n = S.tasks.filter(x => x.status === st.id).length;
    const wip = st.wip > 0 ? `<span class="wip ${n > st.wip ? 'over' : n === st.wip ? 'at' : ''}" title="Límite de trabajo en curso: ${st.wip}">${n > st.wip ? icon('alert') : ''}${n}/${st.wip}</span>` : `<span class="col-count">${items.length}</span>`;
    return `<section class="col c-${st.color} ${collapsed ? 'is-collapsed' : ''} ${st.wip > 0 && n > st.wip ? 'is-over' : ''}" data-status="${st.id}" aria-label="${esc(st.name)}" ${collapsed ? `data-a="col-expand" data-id="${st.id}" title="Expandir ${esc(st.name)}"` : ''}>
      <header class="col-h"><span class="station is-done"></span><h2 class="col-name">${esc(st.name)}</h2>${wip}
        <div class="col-tools"><button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="col-collapse" data-id="${st.id}" aria-label="Contraer columna ${esc(st.name)}" title="Contraer">${icon('chevL')}</button></div></header>
      <div class="col-b" data-colb="${st.id}">${items.map(x => cardHTML(x, compact)).join('')}</div>
      <div class="col-f">
        ${ui.composer === st.id ? `<form class="composer" data-form="composer" data-status="${st.id}" autocomplete="off"><textarea class="input" name="q" rows="2" placeholder="Título de la tarjeta. Admite «mañana 3pm #trabajo»" aria-label="Nueva tarjeta en ${esc(st.name)}"></textarea><div class="composer-actions"><button class="btn btn-primary btn-sm">Añadir tarjeta</button><button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="composer-close" aria-label="Cancelar">${icon('x')}</button><span>Enter para añadir</span></div></form>`
          : `<button type="button" class="col-add" data-a="composer-open" data-id="${st.id}">${icon('plus')}Añadir tarjeta</button>`}
        ${archived.length ? `<button type="button" class="col-archived" data-a="show-archived">${plural(archived.length, 'tarjeta completada', 'tarjetas completadas')} hace más de ${ARCHIVE_DAYS} días · mostrar</button>` : ''}
        ${st.group === 'done' && f.showArchived ? `<button type="button" class="col-archived" data-a="show-archived">Ocultar tarjetas antiguas</button>` : ''}
      </div>
    </section>`;
  }).join('');
  return `<header class="vhead">
    <div><h1>Tablero</h1><p>Arrastra las tarjetas entre estados. Configura estados y límites en <a href="#/ajustes">Ajustes</a>.</p></div>
    <div class="toolbar">
      <div class="seg" role="group" aria-label="Densidad"><button type="button" data-a="density" data-v="detailed" aria-pressed="${!compact}">Detallada</button><button type="button" data-a="density" data-v="compact" aria-pressed="${compact}">Compacta</button></div>
      <button type="button" class="btn btn-primary" data-a="board-new">${icon('plus')}Nueva tarea</button>
    </div>
  </header>
  <div class="board-tools">
    <label class="search">${icon('search')}<span class="sr">Buscar tarjetas</span><input class="input" id="boardSearch" type="search" value="${esc(f.q)}" placeholder="Buscar tarjetas…"></label>
    <select class="input" data-bf="label" aria-label="Filtrar por etiqueta"><option value="">Todas las etiquetas</option>${S.labels.map(l => `<option value="${l.id}" ${f.label === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
    <select class="input" data-bf="prio" aria-label="Filtrar por prioridad"><option value="">Toda prioridad</option>${PRIORITIES.map(p => `<option value="${p.v}" ${String(f.prio) === String(p.v) ? 'selected' : ''}>${p.name}</option>`).join('')}</select>
    <div class="seg" role="group" aria-label="Fecha">${whens.map(([k, l]) => `<button type="button" data-a="bwhen" data-v="${k}" aria-pressed="${f.when === k}">${l}</button>`).join('')}</div>
    ${filtered ? `<button type="button" class="btn btn-ghost" data-a="bclear">${icon('x')}Quitar filtros</button>` : ''}
  </div>
  <div class="board ${compact ? 'is-compact' : ''}" id="board">${cols}</div>`;
}

function cardHTML(x, compact) {
  const labels = (x.labels || []).map(labelById).filter(Boolean);
  const lab = labels.length ? (compact
    ? `<div class="card-labels">${labels.map(l => `<span class="lbar c-${l.color}" title="${esc(l.name)}"></span>`).join('')}</div>`
    : `<div class="card-labels">${labels.map(l => `<span class="chip c-${l.color}"><span class="dot"></span>${esc(l.name)}</span>`).join('')}</div>`) : '';
  const badges = [];
  if (x.blocked) badges.push(`<span class="chip chip-danger" title="${esc(x.blockedReason || 'Bloqueada')}">${icon('block')}Bloqueada</span>`);
  if (x.date) {
    const late = isOverdue(x), today = x.date === todayS() && !isDone(x);
    const cls = isDone(x) ? 'chip-ok' : late ? 'chip-danger' : today ? 'chip-warn' : '';
    badges.push(`<span class="chip ${cls}">${icon('calendar')}${esc(fmtRel(x.date))}${x.start ? ' · ' + fmtTime(x.start) : ''}</span>`);
  }
  if (x.priority > 0) { const p = prioOf(x.priority); badges.push(`<span class="bd ${x.priority === 4 ? 'bd-danger' : x.priority === 3 ? 'bd-warn' : ''}" title="Prioridad ${p.name.toLowerCase()}">${icon('flag')}${compact ? '' : p.name}</span>`); }
  const cl = x.checklist || [];
  if (cl.length) { const n = cl.filter(c => c.done).length; badges.push(`<span class="bd ${n === cl.length ? 'bd-ok' : ''}" title="Checklist">${icon('checklist')}${n}/${cl.length}</span>`); }
  if ((x.links || []).length) badges.push(`<span class="bd" title="Enlaces">${icon('link')}${x.links.length}</span>`);
  if (x.notes && compact) badges.push(`<span class="bd" title="Tiene notas">${icon('notes')}</span>`);
  return `<article class="card ${isDone(x) ? 'is-done' : ''} ${x.blocked ? 'is-blocked' : ''}" draggable="true" data-card="${x.id}" data-a="task-open" data-id="${x.id}" tabindex="0" aria-label="${esc(x.title)}">
    ${lab}
    <div class="card-top">${stationBtn(x, 'sm')}<div class="card-title">${esc(x.title)}</div></div>
    ${x.notes && !compact ? `<div class="card-notes">${esc(x.notes)}</div>` : ''}
    ${badges.length ? `<div class="meta">${badges.join('')}</div>` : ''}
  </article>`;
}

/* Arrastrar tarjetas entre columnas y reordenar */
let cardDrag = null;
function afterBoard() {
  const board = $('#board');
  if (!board) return;
  const search = $('#boardSearch');
  if (search) search.addEventListener('input', () => {
    ui.board.q = search.value;
    const pos = search.selectionStart;
    renderMain();
    const s2 = $('#boardSearch'); s2.focus(); s2.setSelectionRange(pos, pos);
  });
  const comp = $('[data-form="composer"] textarea');
  if (comp) {
    comp.focus();
    comp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); comp.form.requestSubmit(); }
      if (e.key === 'Escape') { e.stopPropagation(); ui.composer = null; renderMain(); }
    });
  }
  board.addEventListener('dragstart', e => {
    const c = e.target.closest('[data-card]');
    if (!c) return;
    cardDrag = { id: c.dataset.card, h: c.offsetHeight };
    e.dataTransfer.setData('text/plain', c.dataset.card);
    e.dataTransfer.effectAllowed = 'move';
    requestAnimationFrame(() => c.classList.add('is-dragging'));
  });
  board.addEventListener('dragend', () => { cleanupDrag(); });
  board.addEventListener('dragover', e => {
    if (!cardDrag) return;
    const colb = e.target.closest('[data-colb]') || (e.target.closest('.col') && $('[data-colb]', e.target.closest('.col')));
    if (!colb) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    let ph = $('.drop-ph', board);
    if (!ph) { ph = document.createElement('div'); ph.className = 'drop-ph'; ph.style.height = cardDrag.h + 'px'; }
    const cards = $$('[data-card]:not(.is-dragging)', colb);
    const after = cards.find(c => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    if (after) { if (ph.nextSibling !== after) colb.insertBefore(ph, after); }
    else if (ph.parentElement !== colb || ph.nextSibling) colb.appendChild(ph);
  });
  board.addEventListener('drop', e => {
    if (!cardDrag) return;
    const ph = $('.drop-ph', board);
    if (!ph) return;
    e.preventDefault();
    const colb = ph.parentElement, statusId = colb.dataset.colb;
    const t = taskById(cardDrag.id);
    const prevEl = ph.previousElementSibling && ph.previousElementSibling.matches('[data-card]') ? taskById(ph.previousElementSibling.dataset.card) : null;
    const nextEl = ph.nextElementSibling && ph.nextElementSibling.matches('[data-card]') ? taskById(ph.nextElementSibling.dataset.card) : null;
    let order;
    if (prevEl && nextEl) order = (prevEl.order + nextEl.order) / 2;
    else if (prevEl) order = prevEl.order + 1;
    else if (nextEl) order = nextEl.order - 1;
    else order = 1;
    const prev = { status: t.status, order: t.order };
    const st = statusById(statusId);
    const moved = t.status !== statusId;
    if (moved && !isDone(t)) t.prevStatus = t.status;
    updateTask(t, { status: statusId, order });
    cleanupDrag();
    render();
    if (moved) {
      const n = S.tasks.filter(x => x.status === statusId).length;
      const warn = st.wip > 0 && n > st.wip ? ` · Superaste el límite de ${st.wip}` : '';
      toast(`Movida a ${st.name}${warn}`, { label: 'Deshacer', fn: () => { updateTask(t, prev); render(); } });
    }
  });
}
function cleanupDrag() {
  cardDrag = null;
  $$('.drop-ph').forEach(x => x.remove());
  $$('.card.is-dragging').forEach(x => x.classList.remove('is-dragging'));
}
function submitComposer(form) {
  const ta = $('textarea', form);
  const p = parseQuick(ta.value);
  if (!p.title) { ta.focus(); return; }
  createTask({ title: p.title, date: p.date, start: p.start, end: p.end, labels: p.labels, priority: p.priority ?? 0, repeat: p.repeat, status: form.dataset.status });
  ta.value = '';
  renderMain();
}
