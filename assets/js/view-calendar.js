/* Ritmo — Calendario (inspirado en Notion Calendar): día, semana y mes */
'use strict';

const HOUR = 48;
const SNAP = 15;

function viewCalendar() {
  const m = ui.calMode, cur = ui.cur;
  let title, sub, body;
  if (m === 'month') {
    const d = pd(cur);
    title = cap(MONTHS[d.getMonth()]); sub = d.getFullYear(); body = monthHTML();
  } else if (m === 'week') {
    let days = weekDays(weekStartS(cur));
    if (!S.settings.showWeekends) days = days.filter(d => !isWeekend(d));
    const a = pd(days[0]), b = pd(days[days.length - 1]);
    title = a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} de ${MONTHS[b.getMonth()]}` : `${fmtDay(days[0])} – ${fmtDay(days[days.length - 1])}`;
    sub = b.getFullYear(); body = gridHTML(days);
  } else {
    title = cap(fmtLong(cur)); sub = pd(cur).getFullYear(); body = gridHTML([cur]);
  }
  const modes = [['day', 'Día', 'D'], ['week', 'Semana', 'W'], ['month', 'Mes', 'M']];
  return `<header class="vhead">
    <div class="cal-title"><h1>${esc(title)}</h1><small>${sub}</small></div>
    <div class="toolbar cal-tools">
      <div class="seg" role="group" aria-label="Vista del calendario">${modes.map(([k, l, key]) => `<button type="button" data-a="cal-mode" data-v="${k}" aria-pressed="${m === k}" title="${l} (${key})">${l}</button>`).join('')}</div>
      <button type="button" class="btn" data-a="cal-today" title="Ir a hoy (T)">Hoy</button>
      <button type="button" class="btn btn-icon" data-a="cal-nav" data-v="-1" aria-label="Periodo anterior" title="Anterior (K)">${icon('chevL')}</button>
      <button type="button" class="btn btn-icon" data-a="cal-nav" data-v="1" aria-label="Periodo siguiente" title="Siguiente (J)">${icon('chevR')}</button>
      <button type="button" class="btn btn-primary" data-a="cal-new">${icon('plus')}Nueva tarea</button>
    </div>
  </header>${body}`;
}

function dayItems(d) {
  return tasksOn(d).sort((a, b) => (a.start ? 1 : 0) - (b.start ? 1 : 0) || byStart(a, b));
}
function pillHTML(x) {
  return `<div class="pill c-${taskColor(x)} ${isDone(x) ? 'is-done' : ''}" role="button" tabindex="0" draggable="true" data-a="task-open" data-id="${x.id}" ${x._occ ? `data-occ="${x._occ}"` : ''} data-drag="${x.id}" title="${esc(x.title)}${x.start ? ' · ' + fmtTime(x.start) : ''} · ${esc(statusById(x.status).name)}"><span class="pill-dot"></span><span class="pill-t">${x.start ? `<b>${fmtTime(x.start)}</b>` : ''}${esc(x.title)}</span>${x._occ ? icon('habits', 'pill-rep') : ''}</div>`;
}

function monthHTML() {
  const d = pd(ui.cur);
  const first = new Date(d.getFullYear(), d.getMonth(), 1), last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  const start = ds(weekStartOf(first));
  const weeks = Math.ceil((diffDays(ds(last), start) + 1) / 7);
  const t = todayS(), showWE = S.settings.showWeekends;
  let html = dowOrder().filter(g => showWE || (g !== 0 && g !== 6)).map(g => `<div class="dow">${DAY3[g]}</div>`).join('');
  for (let i = 0; i < weeks * 7; i++) {
    const k = addDaysS(start, i), kd = pd(k);
    if (!showWE && isWeekend(k)) continue;
    const items = dayItems(k);
    const max = items.length > 3 ? 2 : 3;
    const hp = k <= t ? dayHabitProgress(k) : null;
    const hab = hp && hp.total && hp.total <= 10 ? `<div class="cell-hab" title="${hp.done} de ${hp.total} hábitos">${Array.from({ length: hp.total }, (_, j) => `<i class="${j < hp.done ? 'on' : ''}"></i>`).join('')}</div>` : '';
    html += `<div class="cell ${kd.getMonth() !== d.getMonth() ? 'is-out' : ''} ${k === t ? 'is-today' : ''} ${isWeekend(k) ? 'is-weekend' : ''}" data-a="cell" data-date="${k}" data-drop="${k}">
      <div class="cell-top"><button type="button" class="cell-n" data-a="goday" data-date="${k}" aria-label="Ver ${fmtLong(k)}">${kd.getDate()}</button><button type="button" class="cell-add" data-a="cell" data-date="${k}" aria-label="Nueva tarea el ${fmtLong(k)}" title="Nueva tarea">${icon('plus')}</button></div>
      ${items.slice(0, max).map(pillHTML).join('')}
      ${items.length > max ? `<button type="button" class="cell-more" data-a="goday" data-date="${k}">+${items.length - max} más</button>` : ''}
      ${hab}
    </div>`;
  }
  return `<div class="month ${showWE ? '' : 'no-weekends'}" role="grid" aria-label="Mes">${html}</div>`;
}

function layoutDay(list) {
  const items = list.map(t => ({ t, s: toMin(t.start), e: Math.max(toMin(endOf(t)), toMin(t.start) + 15) })).sort((a, b) => a.s - b.s || b.e - a.e);
  const out = [];
  let cluster = [], end = -1;
  const flush = () => {
    const cols = [];
    cluster.forEach(it => {
      let c = cols.findIndex(last => last <= it.s);
      if (c === -1) { c = cols.length; cols.push(it.e); } else cols[c] = it.e;
      it.col = c;
    });
    cluster.forEach(it => { it.n = cols.length; });
    out.push(...cluster);
    cluster = [];
  };
  items.forEach(it => { if (cluster.length && it.s >= end) { flush(); end = -1; } cluster.push(it); end = Math.max(end, it.e); });
  if (cluster.length) flush();
  return out;
}
function evHTML(it) {
  const x = it.t;
  const top = it.s / 60 * HOUR, h = Math.max(20, (it.e - it.s) / 60 * HOUR - 2);
  const w = 100 / it.n, left = it.col * w;
  const short = h < 40;
  const time = short && it.n > 1 ? '' : `<span class="ev-time">${short || it.n > 1 ? fmtTime(x.start) : `${fmtTime(x.start)} – ${fmtTime(endOf(x))}`}</span>`;
  return `<div class="ev c-${taskColor(x)} ${isDone(x) ? 'is-done' : ''} ${short ? 'is-short' : ''}" style="top:${top}px;height:${h}px;left:calc(${left}% + 2px);width:calc(${w}% - 5px)" data-ev="${x.id}" ${x._occ ? `data-occ="${x._occ}"` : ''} role="button" tabindex="0" title="${esc(x.title)} · ${fmtTime(x.start)} – ${fmtTime(endOf(x))}" aria-label="${esc(x.title)}, de ${fmtTime(x.start)} a ${fmtTime(endOf(x))}"><b>${esc(x.title)}</b>${time}<span class="ev-resize" data-resize aria-hidden="true"></span></div>`;
}

function gridHTML(days) {
  const t = todayS();
  const head = days.map(d => {
    const p = d <= t ? dayHabitProgress(d) : null;
    return `<div class="tg-day ${d === t ? 'is-today' : ''}"><span class="tg-wd">${DAY3[pd(d).getDay()]}</span><button type="button" class="tg-num num" data-a="goday" data-date="${d}" aria-label="Ver ${fmtLong(d)}">${pd(d).getDate()}</button><span class="tg-hab">${p && p.total ? `${p.done}/${p.total} hábitos` : '&nbsp;'}</span></div>`;
  }).join('');
  const allday = days.map(d => `<div class="tg-ad" data-a="ad-cell" data-date="${d}" data-drop="${d}" data-allday="1">${tasksOn(d).filter(x => !x.start).sort(byOrder).map(pillHTML).join('')}</div>`).join('');
  const hours = Array.from({ length: 24 }, (_, h) => (h ? `<span style="top:${h * HOUR}px">${fmtHour(h)}</span>` : '')).join('')
    + (days.includes(t) ? `<b class="now-tag" style="top:${nowMin() / 60 * HOUR}px">${fmtTime(fromMin(nowMin()))}</b>` : '');
  const cols = days.map(d => {
    const evs = layoutDay(tasksOn(d).filter(x => x.start));
    return `<div class="tg-col ${isWeekend(d) ? 'is-weekend' : ''}" data-col="${d}" aria-label="${fmtLong(d)}">${evs.map(evHTML).join('')}${d === t ? `<div class="now-line" style="top:${nowMin() / 60 * HOUR}px"></div>` : ''}</div>`;
  }).join('');
  return `<div class="tg" style="--n:${days.length}">
    <div class="tg-head" style="padding-right:var(--sbw,0px)"><div></div>${head}</div>
    <div class="tg-allday" style="padding-right:var(--sbw,0px)"><div class="tg-gut">Todo el día</div>${allday}</div>
    <div class="tg-scroll" id="tgScroll"><div class="tg-body"><div class="tg-hours">${hours}</div>${cols}</div></div>
  </div>`;
}

/* ---------- Interacciones ---------- */
function afterCalendar() {
  const sc = $('#tgScroll');
  if (!sc) return;
  if (ui.tgScroll == null) {
    // como Notion Calendar: abre en la hora de inicio, o cerca de la hora actual si hoy está en pantalla
    const showsToday = !!$('.tg-col[data-col="' + todayS() + '"]');
    const h = showsToday && nowMin() / 60 > S.settings.dayStart + 8 ? nowMin() / 60 - 3 : S.settings.dayStart;
    sc.scrollTop = Math.max(0, h * HOUR - 12);
  } else sc.scrollTop = ui.tgScroll;
  requestAnimationFrame(() => {
    sc.addEventListener('scroll', () => { if (sc.isConnected) ui.tgScroll = sc.scrollTop; }, { passive: true });
  });
  $('.tg').style.setProperty('--sbw', (sc.offsetWidth - sc.clientWidth) + 'px');
  $$('.tg-col').forEach(col => col.addEventListener('pointerdown', onColDown));
}
const minAt = (col, y) => (y - col.getBoundingClientRect().top) / HOUR * 60;

function onColDown(e) {
  if (e.button !== 0) return;
  const evEl = e.target.closest('.ev');
  if (evEl) return startEvDrag(e, evEl);
  const col = e.currentTarget, date = col.dataset.col;
  e.preventDefault();
  const a = clamp(Math.floor(minAt(col, e.clientY) / SNAP) * SNAP, 0, 24 * 60 - SNAP);
  let b = a, moved = false;
  const ghost = document.createElement('div');
  ghost.className = 'ev-ghost';
  const paint = (s, en) => {
    ghost.style.top = s / 60 * HOUR + 'px';
    ghost.style.height = Math.max(18, (en - s) / 60 * HOUR - 2) + 'px';
    ghost.textContent = `${fmtTime(fromMin(s))} – ${fmtTime(fromMin(en))}`;
  };
  const move = ev => {
    if (!moved && Math.abs(ev.clientY - e.clientY) < 6) return;
    if (!moved) { moved = true; col.appendChild(ghost); }
    b = clamp(Math.round(minAt(col, ev.clientY) / SNAP) * SNAP, 0, 24 * 60);
    const s = Math.min(a, b), en = Math.max(a, b);
    paint(s, Math.max(en, s + SNAP));
  };
  const up = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    let s, en;
    if (!moved) { s = Math.floor(a / 30) * 30; en = s + 60; col.appendChild(ghost); }
    else { s = Math.min(a, b); en = Math.max(a, b); if (en - s < SNAP) en = s + 30; }
    en = Math.min(en, 24 * 60 - 1);
    paint(s, en);
    openQuickCreate(ghost.getBoundingClientRect(), { date, start: fromMin(s), end: fromMin(en), side: 'right', onClose: () => ghost.remove() });
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
}

function startEvDrag(e, el) {
  const t = taskById(el.dataset.ev);
  if (!t) return;
  if (e.target.closest('[data-resize]')) return startResize(e, el, t);
  e.preventDefault();
  const cols = $$('.tg-col');
  const s0 = toMin(t.start), dur = Math.max(SNAP, toMin(endOf(t)) - s0);
  const grab = minAt(el.parentElement, e.clientY) - s0;
  const prev = { date: t.date, start: t.start, end: t.end };
  let moved = false, target = { d: t.date, s: s0 };
  const move = ev => {
    if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return;
    if (!moved) { moved = true; el.classList.add('is-moving'); closePop(); }
    const hit = isRepeat(t) ? el.parentElement : (cols.find(c => { const r = c.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX < r.right; }) || el.parentElement);
    const s = clamp(Math.round((minAt(hit, ev.clientY) - grab) / SNAP) * SNAP, 0, 24 * 60 - dur);
    target = { d: hit.dataset.col, s };
    if (el.parentElement !== hit) hit.appendChild(el);
    el.style.top = s / 60 * HOUR + 'px';
    el.style.left = '2px';
    el.style.width = 'calc(100% - 5px)';
    $('.ev-time', el).textContent = `${fmtTime(fromMin(s))} – ${fmtTime(fromMin(s + dur))}`;
  };
  const up = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    if (!moved) { openTask(t.id, el.dataset.occ); return; }
    if (isRepeat(t)) {
      if (target.s === s0) { render(); return; }
      const before = { start: t.start, end: t.end };
      updateTask(t, { start: fromMin(target.s), end: fromMin(target.s + dur) });
      render();
      toast(`Hora cambiada en toda la serie · ${fmtTime(fromMin(target.s))}`, { label: 'Deshacer', fn: () => { updateTask(t, before); render(); } });
      return;
    }
    if (target.d === prev.date && target.s === s0) { render(); return; }
    updateTask(t, { date: target.d, start: fromMin(target.s), end: fromMin(target.s + dur) });
    render();
    toast(`Movida a ${fmtRel(target.d).toLowerCase()} · ${fmtTime(fromMin(target.s))}`, { label: 'Deshacer', fn: () => { updateTask(t, prev); render(); } });
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
}

function startResize(e, el, t) {
  e.preventDefault();
  e.stopPropagation();
  const col = el.parentElement, s0 = toMin(t.start);
  let en = toMin(endOf(t));
  const move = ev => {
    en = clamp(Math.round(minAt(col, ev.clientY) / SNAP) * SNAP, s0 + SNAP, 24 * 60 - 1);
    el.style.height = Math.max(18, (en - s0) / 60 * HOUR - 2) + 'px';
    $('.ev-time', el).textContent = `${fmtTime(t.start)} – ${fmtTime(fromMin(en))}`;
  };
  const up = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    updateTask(t, { end: fromMin(en) });
    render();
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
}

/* Arrastrar píldoras (mes y fila "todo el día") con HTML5 DnD */
let dragId = null;
function bindPillDnD(root) {
  const zoneOf = el => el.closest('[data-drop], .tg-col');
  root.addEventListener('dragstart', e => {
    const p = e.target.closest('[data-drag]');
    if (!p) return;
    dragId = p.dataset.drag;
    e.dataTransfer.setData('text/plain', dragId);
    e.dataTransfer.effectAllowed = 'move';
    requestAnimationFrame(() => p.classList.add('is-dragging'));
  });
  root.addEventListener('dragend', () => {
    $$('.is-dragging, .is-drop', root).forEach(x => x.classList.remove('is-dragging', 'is-drop'));
    dragId = null;
  });
  root.addEventListener('dragover', e => {
    if (!dragId) return;
    const z = zoneOf(e.target);
    if (!z) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!z.classList.contains('is-drop')) { $$('.is-drop', root).forEach(x => x.classList.remove('is-drop')); z.classList.add('is-drop'); }
  });
  root.addEventListener('drop', e => {
    if (!dragId) return;
    const z = zoneOf(e.target);
    if (!z) return;
    e.preventDefault();
    const t = taskById(dragId);
    if (!t) return;
    if (isRepeat(t)) { dragId = null; render(); toast('Esta tarea se repite: cambia sus días desde «Repetir» en su detalle.'); return; }
    const prev = { date: t.date, start: t.start, end: t.end };
    if (z.classList.contains('tg-col')) {
      const dur = t.start ? toMin(endOf(t)) - toMin(t.start) : 60;
      const s = clamp(Math.round(minAt(z, e.clientY) / SNAP) * SNAP, 0, 24 * 60 - dur);
      updateTask(t, { date: z.dataset.col, start: fromMin(s), end: fromMin(s + dur) });
    } else if (z.dataset.allday) {
      updateTask(t, { date: z.dataset.drop, start: '', end: '' });
    } else {
      if (z.dataset.drop === t.date) return;
      updateTask(t, { date: z.dataset.drop });
    }
    dragId = null;
    render();
    toast(`Movida a ${fmtRel(t.date).toLowerCase()}${t.start ? ' · ' + fmtTime(t.start) : ''}`, { label: 'Deshacer', fn: () => { updateTask(t, prev); render(); } });
  });
}

function calNav(dir) {
  const c = pd(ui.cur);
  if (ui.calMode === 'month') ui.cur = ds(new Date(c.getFullYear(), c.getMonth() + dir, 1));
  else ui.cur = addDaysS(ui.cur, dir * (ui.calMode === 'week' ? 7 : 1));
  render();
}
function setCalMode(m) {
  ui.calMode = m;
  ui.tgScroll = null;
  S.settings.calMode = m;
  save();
  render();
}
