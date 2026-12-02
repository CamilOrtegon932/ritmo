/* Ritmo — capas de interfaz: aviso, popover, menú, panel lateral, paleta y ayuda */
'use strict';

const ui = {
  view: 'hoy',
  cur: todayS(),
  calMode: S.settings.calMode || 'week',
  board: { q: '', label: '', prio: '', when: 'all', showArchived: false },
  composer: null,
  hEnd: todayS(),
  peek: null,
  flash: null,
  capture: '',
  tgScroll: null
};

/* ---------- Aviso con acción ---------- */
let toastTimer = null;
function toast(msg, action) {
  const el = $('#toast');
  if (!el) return;
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) $('button', el).onclick = () => { action.fn(); el.classList.remove('is-on'); };
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), action ? 6000 : 2600);
}

/* ---------- Popover anclado ---------- */
let popState = null;
function openPop(anchor, html, opts = {}) {
  closePop();
  const layer = $('#pop-layer');
  const pop = document.createElement('div');
  pop.className = 'pop ' + (opts.cls || '');
  pop.setAttribute('role', opts.role || 'dialog');
  pop.innerHTML = html;
  layer.appendChild(pop);
  const r = anchor instanceof Element ? anchor.getBoundingClientRect() : anchor;
  const pw = pop.offsetWidth, ph = pop.offsetHeight, vw = innerWidth, vh = innerHeight;
  let left = opts.side === 'right' ? r.right + 8 : r.left;
  let top = opts.side === 'right' ? r.top : r.bottom + 6;
  if (left + pw > vw - 8) left = opts.side === 'right' ? r.left - pw - 8 : r.right - pw;
  if (left < 8) left = 8;
  if (top + ph > vh - 8) top = Math.max(8, (opts.side === 'right' ? r.bottom : r.top - 6) - ph);
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
  popState = { el: pop, onClose: opts.onClose, returnFocus: document.activeElement };
  if (opts.onMount) opts.onMount(pop);
  setTimeout(() => document.addEventListener('pointerdown', popOutside, true), 0);
  return pop;
}
function popOutside(e) {
  if (popState && !popState.el.contains(e.target)) closePop();
}
function closePop() {
  if (!popState) return;
  const st = popState;
  popState = null;
  document.removeEventListener('pointerdown', popOutside, true);
  st.el.remove();
  if (st.onClose) st.onClose();
}

/* Menú contextual: items = [{icon,label,hint,fn,danger}] | 'sep' */
function openMenu(anchor, items, opts = {}) {
  const html = items.map((it, i) => it === 'sep' ? '<div class="menu-sep" role="separator"></div>'
    : it.html ? it.html
    : `<button type="button" class="menu-item ${it.danger ? 'danger' : ''}" role="menuitem" data-mi="${i}">${it.icon ? icon(it.icon) : ''}${esc(it.label)}${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</button>`).join('');
  return openPop(anchor, html, {
    cls: 'menu', role: 'menu', side: opts.side,
    onMount(pop) {
      pop.addEventListener('click', e => {
        const b = e.target.closest('[data-mi]');
        if (!b) return;
        const it = items[Number(b.dataset.mi)];
        closePop();
        it.fn();
      });
      pop.addEventListener('keydown', e => {
        const btns = $$('.menu-item', pop);
        const i = btns.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
      });
      const first = $('.menu-item, input', pop);
      if (first) first.focus();
      if (opts.onMount) opts.onMount(pop);
    }
  });
}

/* Selector de fecha propio: mes compacto + atajos, con el vocabulario de fechas de la app */
function datePickerHTML(month, value) {
  const t = todayS(), start = ds(weekStartOf(month));
  const nextMon = addDaysS(t, ((1 - pd(t).getDay() + 7) % 7) || 7);
  let cells = dowOrder().map(g => `<span class="dp-dow" aria-hidden="true">${DAY1[g]}</span>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = addDaysS(start, i), dd = pd(d);
    cells += `<button type="button" class="dp-day num ${dd.getMonth() !== month.getMonth() ? 'is-out' : ''} ${d === t ? 'is-today' : ''} ${d === value ? 'is-sel' : ''}" data-d="${d}" aria-label="${fmtLong(d)}" aria-pressed="${d === value}">${dd.getDate()}</button>`;
  }
  return `<div class="dp-head"><button type="button" class="btn btn-ghost btn-sm btn-icon" data-m="-1" aria-label="Mes anterior">${icon('chevL')}</button><b>${cap(MONTHS[month.getMonth()])} ${month.getFullYear()}</b><button type="button" class="btn btn-ghost btn-sm btn-icon" data-m="1" aria-label="Mes siguiente">${icon('chevR')}</button></div>
    <div class="dp-grid">${cells}</div>
    <div class="dp-quick"><button type="button" data-d="${t}">Hoy</button><button type="button" data-d="${addDaysS(t, 1)}">Mañana</button><button type="button" data-d="${nextMon}">Próximo lunes</button>${value ? '<button type="button" data-d="">Sin fecha</button>' : ''}</div>`;
}
function openDatePicker(anchor, value, onPick) {
  let month = value ? pd(value) : new Date();
  month = new Date(month.getFullYear(), month.getMonth(), 1);
  openPop(anchor, datePickerHTML(month, value), {
    cls: 'dp', role: 'dialog',
    onMount(pop) {
      pop.setAttribute('aria-label', 'Elegir fecha');
      pop.addEventListener('click', e => {
        const m = e.target.closest('[data-m]');
        if (m) { month = new Date(month.getFullYear(), month.getMonth() + Number(m.dataset.m), 1); pop.innerHTML = datePickerHTML(month, value); return; }
        const b = e.target.closest('[data-d]');
        if (b) { closePop(); onPick(b.dataset.d); }
      });
      const sel = $('.dp-day.is-sel, .dp-day.is-today', pop);
      if (sel) sel.focus();
    }
  });
}

/* Selector de hora en franjas de 15 min, con el formato elegido en Ajustes (12 h / 24 h) */
function timeOptions(value, { after = null, none = 'Sin hora' } = {}) {
  const mins = [];
  for (let m = 0; m < 1440; m += 15) mins.push(m);
  if (value && !mins.includes(toMin(value))) { mins.push(toMin(value)); mins.sort((a, b) => a - b); }
  let html = none ? `<option value="">${none}</option>` : '';
  mins.forEach(m => {
    if (after != null && m <= after) return;
    const v = fromMin(m);
    html += `<option value="${v}" ${v === value ? 'selected' : ''}>${fmtTime(v)}${after != null ? ` (${fmtDur(m - after)})` : ''}</option>`;
  });
  return html;
}

/* ---------- Creación rápida en el calendario (estilo Notion Calendar) ---------- */
function openQuickCreate(anchor, preset = {}) {
  const date = preset.date || ui.cur;
  const labels = S.labels.map(l => `<label class="ltoggle c-${l.color}"><input type="checkbox" name="labels" value="${l.id}"><span>${esc(l.name)}</span></label>`).join('');
  const statuses = S.statuses.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
  const html = `<form class="qc" autocomplete="off">
    <input class="qc-title" name="title" placeholder="Nombre de la tarea" aria-label="Nombre de la tarea" required>
    <div class="qc-hints" aria-live="polite"></div>
    <div class="qc-row">${icon('calendar')}<input type="hidden" name="date" value="${date}"><div class="qc-date"><button type="button" class="btn btn-ghost btn-sm btn-icon" data-step="-1" aria-label="Día anterior">${icon('chevL')}</button><span aria-live="polite">${esc(cap(fmtLong(date)))}</span><button type="button" class="btn btn-ghost btn-sm btn-icon" data-step="1" aria-label="Día siguiente">${icon('chevR')}</button></div></div>
    <div class="qc-row">${icon('clock')}<select class="input input-sm" name="start" aria-label="Hora de inicio">${timeOptions(preset.start || '', { none: 'Todo el día' })}</select><span>–</span><select class="input input-sm" name="end" aria-label="Hora de fin" ${preset.start ? '' : 'disabled'}>${preset.start ? timeOptions(preset.end || fromMin(toMin(preset.start) + 60), { after: toMin(preset.start), none: '' }) : '<option value="">—</option>'}</select></div>
    <div class="qc-row">${icon('status')}<select class="input input-sm" name="status" aria-label="Estado">${statuses}</select></div>
    <div class="qc-row">${icon('habits')}<select class="input input-sm" name="repeat" aria-label="Repetir">${REPEATS.map(r => `<option value="${r.v}">${r.n}</option>`).join('')}</select></div>
    <div class="qc-labels">${labels}</div>
    <div class="qc-actions"><button type="button" class="btn btn-ghost btn-sm" data-more>Más opciones</button><button class="btn btn-primary btn-sm">Crear tarea</button></div>
  </form>`;
  openPop(anchor, html, {
    side: preset.side,
    onClose: preset.onClose,
    onMount(pop) {
      const f = $('form', pop), title = $('.qc-title', f), hints = $('.qc-hints', f);
      title.focus();
      $$('[data-step]', f).forEach(b => b.addEventListener('click', () => {
        f.date.value = addDaysS(f.date.value || todayS(), Number(b.dataset.step));
        $('.qc-date span', f).textContent = cap(fmtLong(f.date.value));
      }));
      f.start.addEventListener('change', () => {
        const s = f.start.value;
        f.end.disabled = !s;
        f.end.innerHTML = s ? timeOptions(fromMin(Math.min(toMin(s) + 60, 1439)), { after: toMin(s), none: '' }) : '<option value="">—</option>';
      });
      title.addEventListener('input', () => {
        const p = parseQuick(title.value);
        hints.innerHTML = quickChips(p);
      });
      const submit = (open) => {
        const fd = new FormData(f);
        const p = parseQuick(fd.get('title'));
        if (!p.title) { title.focus(); return; }
        const qDate = (p.repeat ? '' : p.date) || fd.get('date') || p.date || '';
        const rf = fd.get('repeat');
        const repeat = p.repeat || (rf ? { freq: rf, days: rf === 'weekly' ? [pd(qDate || todayS()).getDay()] : [], until: '' } : null);
        const t = createTask({
          title: p.title,
          repeat,
          date: qDate,
          start: p.start || fd.get('start') || '',
          end: p.start ? p.end : (fd.get('end') || ''),
          status: fd.get('status'),
          labels: [...new Set([...fd.getAll('labels'), ...p.labels])],
          priority: p.priority ?? 0
        });
        closePop();
        render();
        if (open) openTask(t.id);
        else toast(`Tarea creada · ${fmtRel(t.date) || 'sin fecha'}${t.start ? ' ' + fmtTime(t.start) : ''}`, { label: 'Abrir', fn: () => openTask(t.id) });
      };
      f.addEventListener('submit', e => { e.preventDefault(); submit(false); });
      $('[data-more]', f).addEventListener('click', () => submit(true));
    }
  });
}

/* ---------- Panel lateral (side peek) ---------- */
function openTask(id, occ) { ui.peek = { kind: 'task', id, occ: occ || '' }; renderPeek(true); }
function openHabit(id) { ui.peek = { kind: 'habit', id }; renderPeek(true); }
function openHabitEditor(id, tpl) { ui.peek = { kind: 'habit-edit', id: id || null, tpl: tpl || null }; renderPeek(true); }
function closePeek() {
  const p = $('#peek');
  if (ui.peek && ui.peek.kind === 'task') {
    const t = taskById(ui.peek.id);
    if (t && !t.title.trim()) { updateTask(t, { title: 'Sin título' }); ui.peek = null; render(); }
  }
  ui.peek = null;
  p.classList.remove('is-open');
  p.setAttribute('aria-hidden', 'true');
  p.inert = true;
}
function renderPeek(focus) {
  const p = $('#peek');
  if (!ui.peek) return closePeek();
  let html = '';
  if (ui.peek.kind === 'task') {
    const t = taskById(ui.peek.id);
    if (!t) return closePeek();
    html = taskPeekHTML(t);
  } else if (ui.peek.kind === 'habit') {
    const h = habitById(ui.peek.id);
    if (!h) return closePeek();
    html = habitPeekHTML(h);
  } else if (ui.peek.kind === 'habit-edit') {
    html = habitEditorHTML(ui.peek.id ? habitById(ui.peek.id) : null, ui.peek.tpl);
  }
  const scroll = $('.peek-body', p) ? $('.peek-body', p).scrollTop : 0;
  p.innerHTML = html;
  p.inert = false;
  p.setAttribute('aria-hidden', 'false');
  p.classList.add('is-open');
  if (!focus) { const b = $('.peek-body', p); if (b) b.scrollTop = scroll; }
  $$('textarea[data-autogrow]', p).forEach(autogrow);
  if (focus) {
    const target = ui.peek.kind === 'habit-edit' ? $('[name="name"]', p) : (ui.peek.kind === 'task' && !taskById(ui.peek.id).title ? $('.peek-title', p) : $('.peek-close', p));
    if (target) setTimeout(() => target.focus({ preventScroll: true }), 30);
  }
}
function autogrow(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }

function taskPeekHTML(t) {
  const st = statusById(t.status);
  const occ = isRepeat(t) && ui.peek && ui.peek.occ ? ui.peek.occ : '';
  const done = occ ? !!(t.doneDates && t.doneDates[occ]) : isDone(t);
  const optgroups = GROUPS.map(g => {
    const opts = S.statuses.filter(s => s.group === g.id).map(s => `<option value="${s.id}" ${s.id === t.status ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
    return opts ? `<optgroup label="${g.name}">${opts}</optgroup>` : '';
  }).join('');
  const prios = PRIORITIES.map(p => `<option value="${p.v}" ${p.v === t.priority ? 'selected' : ''}>${p.name}</option>`).join('');
  const pr = prioOf(t.priority);
  const labels = S.labels.map(l => `<label class="ltoggle c-${l.color}"><input type="checkbox" data-f="label" value="${l.id}" ${t.labels.includes(l.id) ? 'checked' : ''}><span>${esc(l.name)}</span></label>`).join('');
  const cl = t.checklist || [];
  const clDone = cl.filter(c => c.done).length;
  const links = (t.links || []).map((l, i) => `<li>${icon('link')}<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.title || hostOf(l.url))}</a><small>${esc(hostOf(l.url))}</small><button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="link-del" data-i="${i}" aria-label="Quitar enlace">${icon('x')}</button></li>`).join('');
  const items = cl.map((c, i) => `<li class="${c.done ? 'is-done' : ''}"><button type="button" class="cbox ${c.done ? 'is-on' : ''}" data-a="cl-toggle" data-i="${i}" aria-label="${c.done ? 'Desmarcar' : 'Marcar'} elemento" aria-pressed="${c.done}">${icon('check')}</button><input class="cl-text" data-cl="${i}" value="${esc(c.text)}" aria-label="Elemento ${i + 1}"><button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="cl-del" data-i="${i}" aria-label="Eliminar elemento">${icon('x')}</button></li>`).join('');
  return `
  <div class="peek-top">
    <div class="peek-crumb">${icon('board')}Tarea</div>
    <button type="button" class="btn btn-sm ${done ? '' : 'btn-primary'}" data-a="peek-done">${icon('check')}${done ? 'Hecha' : 'Marcar hecha'}</button>
    <button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="peek-dup" aria-label="Duplicar tarea" title="Duplicar">${icon('copy')}</button>
    <button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="peek-del" aria-label="Eliminar tarea" title="Eliminar">${icon('trash')}</button>
    <button type="button" class="btn btn-ghost btn-sm btn-icon peek-close" data-a="peek-close" aria-label="Cerrar panel" title="Cerrar (Esc)">${icon('x')}</button>
  </div>
  <div class="peek-body" data-task="${t.id}">
    <textarea class="peek-title" data-f="title" rows="1" data-autogrow placeholder="Sin título" aria-label="Título">${esc(t.title)}</textarea>
    <div class="props">
      <div class="prop-k">${icon('status')}Estado</div>
      <div class="prop-v"><span class="selwrap c-${st.color}"><span class="dot"></span><select class="input" data-f="status" aria-label="Estado">${optgroups}</select></span></div>
      <div class="prop-k">${icon('calendar')}${isRepeat(t) ? 'Empieza' : 'Fecha'}</div>
      <div class="prop-v"><button type="button" class="input date-btn" data-a="pick-date" aria-label="Fecha: ${t.date ? fmtLong(t.date) : 'sin fecha'}. Cambiar">${t.date ? esc(cap(fmtLong(t.date))) : '<span class="hint">Sin fecha</span>'}</button>${isOverdue(t) ? `<span class="chip chip-danger">Vencida</span>` : ''}</div>
      <div class="prop-k">${icon('clock')}Hora</div>
      <div class="prop-v"><select class="input" data-f="start" aria-label="Hora de inicio">${timeOptions(t.start, { none: 'Todo el día' })}</select>${t.start ? `<span class="muted">–</span><select class="input" data-f="end" aria-label="Hora de fin">${timeOptions(endOf(t), { after: toMin(t.start), none: '' })}</select>` : ''}</div>
      <div class="prop-k">${icon('habits')}Repetir</div>
      <div class="prop-v prop-repeat">
        <select class="input" data-f="repeat" aria-label="Repetir">${REPEATS.map(r => `<option value="${r.v}" ${(t.repeat ? t.repeat.freq : '') === r.v ? 'selected' : ''}>${r.n}</option>`).join('')}</select>
        ${isRepeat(t) && t.repeat.freq === 'weekly' ? `<div class="day-row">${dowOrder().map(g => `<label title="${cap(DAYS[g])}"><input type="checkbox" data-f="rday" value="${g}" ${(t.repeat.days && t.repeat.days.length ? t.repeat.days : [pd(t.date).getDay()]).includes(g) ? 'checked' : ''} aria-label="${DAYS[g]}"><span>${DAY1[g]}</span></label>`).join('')}</div>` : ''}
        ${isRepeat(t) ? `<button type="button" class="input date-btn" data-a="pick-until">${t.repeat.until ? 'Hasta el ' + esc(fmtLong(t.repeat.until)) : 'Sin fecha de fin'}</button>
          ${occ ? `<button type="button" class="btn btn-ghost btn-sm" data-a="skip-occ">Quitar solo el ${esc(fmtRel(occ).toLowerCase())}</button>` : ''}` : ''}
      </div>
      <div class="prop-k">${icon('flag')}Prioridad</div>
      <div class="prop-v"><span class="selwrap c-${pr.color}"><span class="dot"></span><select class="input" data-f="priority" aria-label="Prioridad">${prios}</select></span></div>
      <div class="prop-k">${icon('tag')}Etiquetas</div>
      <div class="prop-v">${labels || '<span class="hint">Crea etiquetas en Ajustes</span>'}</div>
      <div class="prop-k">${icon('block')}Bloqueada</div>
      <div class="prop-v"><label class="switch"><input type="checkbox" data-f="blocked" ${t.blocked ? 'checked' : ''} aria-label="Tarea bloqueada"><span></span></label>${t.blocked ? `<input class="input" data-f="blockedReason" value="${esc(t.blockedReason)}" placeholder="¿Qué la bloquea?" style="flex:1;min-width:160px" aria-label="Motivo del bloqueo">` : ''}</div>
    </div>
    <div class="sec-h">Notas</div>
    <textarea class="input notes" data-f="notes" data-autogrow placeholder="Contexto, ideas, próximos pasos…" aria-label="Notas">${esc(t.notes)}</textarea>
    <div class="sec-h">Enlaces <span>${(t.links || []).length || ''}</span></div>
    ${links ? `<ul class="links">${links}</ul>` : ''}
    <form class="inline-form" data-form="link-add" autocomplete="off">
      <input class="input" name="url" placeholder="Pega un enlace (https://…)" aria-label="URL del enlace">
      <input class="input" name="title" placeholder="Título (opcional)" aria-label="Título del enlace" style="max-width:38%">
      <button class="btn">${icon('plus')}Añadir</button>
    </form>
    <div class="sec-h">Checklist <span>${cl.length ? `${clDone}/${cl.length}` : ''}</span></div>
    ${cl.length ? `<div class="cl-bar c-green"><span class="meter"><i style="width:${Math.round(clDone / cl.length * 100)}%;background:var(--ok)"></i></span>${Math.round(clDone / cl.length * 100)} %</div><ul class="checklist">${items}</ul>` : ''}
    <form class="inline-form" data-form="cl-add" autocomplete="off">
      <input class="input" name="text" placeholder="Añadir un paso…" aria-label="Nuevo elemento de checklist">
      <button class="btn">${icon('plus')}Añadir</button>
    </form>
    <div class="peek-meta">Creada ${fmtAgo(t.createdAt)} · Actualizada ${fmtAgo(t.updatedAt)}${t.completedAt ? ` · Completada ${fmtAgo(t.completedAt)}` : ''}</div>
  </div>`;
}

/* Eventos del panel lateral */
function bindPeek() {
  const p = $('#peek');
  let renderTimer = null;
  const soft = () => { clearTimeout(renderTimer); renderTimer = setTimeout(renderMain, 250); };
  p.addEventListener('input', e => {
    const el = e.target;
    if (el.matches('[data-autogrow]')) autogrow(el);
    if (!ui.peek || ui.peek.kind !== 'task') return;
    const t = taskById(ui.peek.id); if (!t) return;
    const f = el.dataset.f;
    if (f === 'title' || f === 'notes' || f === 'blockedReason') { updateTask(t, { [f]: el.value }); soft(); }
  });
  p.addEventListener('change', e => {
    const el = e.target;
    if (!ui.peek || ui.peek.kind !== 'task') return;
    const t = taskById(ui.peek.id); if (!t) return;
    const f = el.dataset.f;
    if (el.dataset.cl != null) {
      const i = Number(el.dataset.cl);
      if (el.value.trim()) t.checklist[i].text = el.value.trim(); else t.checklist.splice(i, 1);
      updateTask(t, {}); renderPeek(); renderMain(); return;
    }
    if (!f || f === 'title' || f === 'notes' || f === 'blockedReason') return;
    if (f === 'label') {
      const set = new Set(t.labels);
      el.checked ? set.add(el.value) : set.delete(el.value);
      updateTask(t, { labels: S.labels.filter(l => set.has(l.id)).map(l => l.id) });
    } else if (f === 'blocked') updateTask(t, { blocked: el.checked });
    else if (f === 'priority') updateTask(t, { priority: Number(el.value) });
    else if (f === 'repeat') {
      const prev = t.repeat || {};
      const date = t.date || todayS();
      updateTask(t, { date, repeat: el.value ? { freq: el.value, days: prev.days && prev.days.length ? prev.days : [pd(date).getDay()], until: prev.until || '' } : null });
    }
    else if (f === 'rday') {
      const set = new Set(t.repeat.days && t.repeat.days.length ? t.repeat.days : [pd(t.date).getDay()]);
      el.checked ? set.add(Number(el.value)) : set.delete(Number(el.value));
      if (!set.size) { toast('Elige al menos un día'); renderPeek(); return; }
      updateTask(t, { repeat: { ...t.repeat, days: [...set] } });
    }
    else if (f === 'status') { if (!isDone(t)) t.prevStatus = t.status; updateTask(t, { status: el.value }); }
    else if (f === 'start') {
      const dur = t.start ? toMin(endOf(t)) - toMin(t.start) : 60;
      updateTask(t, { start: el.value, end: el.value ? fromMin(Math.min(toMin(el.value) + dur, 1439)) : '', date: t.date || (el.value ? todayS() : t.date) });
    }
    else updateTask(t, { [f]: el.value });
    renderPeek(); renderMain();
  });
  p.addEventListener('submit', e => {
    e.preventDefault();
    if (!ui.peek || ui.peek.kind !== 'task') return;
    const t = taskById(ui.peek.id); if (!t) return;
    const f = e.target, kind = f.dataset.form, fd = new FormData(f);
    if (kind === 'link-add') {
      const url = safeUrl(fd.get('url'));
      if (!url) { toast('Escribe un enlace válido (https://…)'); return; }
      t.links = t.links || [];
      t.links.push({ url, title: String(fd.get('title') || '').trim() });
      updateTask(t, {}); renderPeek(); renderMain();
      const u = $('[data-form="link-add"] [name="url"]', p); if (u) u.focus();
    }
    if (kind === 'cl-add') {
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      t.checklist = t.checklist || [];
      t.checklist.push({ id: uid('c'), text, done: false });
      updateTask(t, {}); renderPeek(); renderMain();
      const i = $('[data-form="cl-add"] [name="text"]', p); if (i) i.focus();
    }
  });
}

/* ---------- Paleta de comandos (Ctrl/⌘ K) ---------- */
const VIEW_LIST = [
  { id: 'hoy', name: 'Hoy', icon: 'today', color: 'orange', key: 'H' },
  { id: 'calendario', name: 'Calendario', icon: 'calendar', color: 'blue', key: 'C' },
  { id: 'tablero', name: 'Tablero', icon: 'board', color: 'purple', key: 'T' },
  { id: 'habitos', name: 'Hábitos', icon: 'habits', color: 'green', key: 'B' }
];
let palItems = [], palIndex = 0;
function openPalette(prefill = '') {
  closePop();
  const d = $('#palette');
  d.innerHTML = `<div class="pal-in">${icon('search')}<input id="palInput" placeholder="Busca o escribe una tarea: «Llamar a Ana mañana 3pm #trabajo»" autocomplete="off" aria-label="Buscar o crear" role="combobox" aria-expanded="true" aria-controls="palList"></div>
    <div class="pal-list" id="palList" role="listbox"></div>
    <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> moverse</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span></div>`;
  d.showModal();
  const inp = $('#palInput');
  inp.value = prefill;
  inp.addEventListener('input', () => { palIndex = 0; renderPalette(inp.value); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); palIndex = Math.min(palIndex + 1, palItems.length - 1); paintPal(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); palIndex = Math.max(palIndex - 1, 0); paintPal(); }
    if (e.key === 'Enter') { e.preventDefault(); runPal(palIndex); }
  });
  $('#palList').addEventListener('click', e => { const b = e.target.closest('[data-pi]'); if (b) runPal(Number(b.dataset.pi)); });
  $('#palList').addEventListener('mousemove', e => { const b = e.target.closest('[data-pi]'); if (b && Number(b.dataset.pi) !== palIndex) { palIndex = Number(b.dataset.pi); paintPal(); } });
  palIndex = 0;
  renderPalette(prefill);
  inp.focus();
}
function renderPalette(q) {
  const nq = norm(q.trim());
  const items = [];
  if (q.trim()) {
    const p = parseQuick(q);
    if (p.title) items.push({ g: 'Crear', icon: 'plus', label: `Crear tarea «${p.title}»`, hint: [p.date ? fmtRel(p.date) : 'Sin fecha', p.start ? fmtTime(p.start) : ''].filter(Boolean).join(' · '), fn: () => { const t = createTask({ title: p.title, date: p.date, start: p.start, end: p.end, labels: p.labels, priority: p.priority ?? 0, repeat: p.repeat }); render(); toast('Tarea creada', { label: 'Abrir', fn: () => openTask(t.id) }); } });
  }
  const actions = [
    ...VIEW_LIST.map(v => ({ g: 'Ir a', icon: v.icon, label: v.name, hint: `G ${v.key}`, fn: () => go(v.id) })),
    { g: 'Ir a', icon: 'settings', label: 'Ajustes', hint: 'G A', fn: () => go('ajustes') },
    { g: 'Acciones', icon: 'plus', label: 'Nueva tarea', hint: 'N', fn: () => newTaskShortcut() },
    { g: 'Acciones', icon: 'habits', label: 'Nuevo hábito', fn: () => { go('habitos'); openHabitEditor(); } },
    { g: 'Acciones', icon: 'moon', label: 'Usar tema oscuro', fn: () => setTheme('dark') },
    { g: 'Acciones', icon: 'sun', label: 'Usar tema claro', fn: () => setTheme('light') },
    { g: 'Acciones', icon: 'keyboard', label: 'Ver atajos de teclado', hint: '?', fn: () => openHelp() }
  ];
  actions.forEach(a => { if (!nq || norm(a.label).includes(nq)) items.push(a); });
  if (nq) {
    S.tasks.filter(t => norm(t.title).includes(nq) || norm(t.notes).includes(nq)).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8)
      .forEach(t => items.push({ g: 'Tareas', icon: isDone(t) ? 'check' : 'board', label: t.title || 'Sin título', hint: `${statusById(t.status).name}${t.date ? ' · ' + fmtRel(t.date) : ''}`, fn: () => openTask(t.id) }));
    S.habits.filter(h => norm(h.name).includes(nq)).slice(0, 5)
      .forEach(h => items.push({ g: 'Hábitos', icon: h.icon, label: h.name, hint: freqText(h), fn: () => { go('habitos'); openHabit(h.id); } }));
  }
  palItems = items;
  paintPal();
}
function paintPal() {
  const list = $('#palList');
  if (!list) return;
  if (!palItems.length) { list.innerHTML = '<div class="pal-empty">Sin resultados. Escribe algo para crear una tarea.</div>'; return; }
  let g = '', html = '';
  palItems.forEach((it, i) => {
    if (it.g !== g) { g = it.g; html += `<div class="pal-group">${esc(g)}</div>`; }
    html += `<button type="button" class="pal-item ${i === palIndex ? 'is-active' : ''}" data-pi="${i}" role="option" aria-selected="${i === palIndex}">${icon(it.icon)}<span>${esc(it.label)}</span>${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</button>`;
  });
  list.innerHTML = html;
  const act = $('.pal-item.is-active', list);
  if (act) act.scrollIntoView({ block: 'nearest' });
}
function runPal(i) {
  const it = palItems[i];
  if (!it) return;
  $('#palette').close();
  it.fn();
}

/* ---------- Ayuda de atajos ---------- */
const SHORTCUTS = [
  ['General'],
  ['Buscar, navegar o crear', ['Ctrl', 'K']],
  ['Nueva tarea', ['N']],
  ['Ir a Hoy · Calendario · Tablero · Hábitos', ['G', 'H / C / T / B']],
  ['Ir a Ajustes', ['G', 'A']],
  ['Cerrar panel o ventana', ['Esc']],
  ['Ver esta ayuda', ['?']],
  ['Calendario'],
  ['Ir a hoy', ['T']],
  ['Periodo siguiente', ['J', '→']],
  ['Periodo anterior', ['K', '←']],
  ['Vista día · semana · mes', ['D / W / M']],
  ['Crear tarea en el día actual', ['C']],
  ['Captura rápida'],
  ['Fecha', ['hoy', 'mañana', 'viernes', '15 dic']],
  ['Hora', ['15:00', '3pm', '9-11am']],
  ['Etiqueta y prioridad', ['#trabajo', '!alta']]
];
function shortcutsTable() {
  return `<table class="keys"><tbody>${SHORTCUTS.map(r => r.length === 1
    ? `<tr class="grp"><td colspan="2">${r[0]}</td></tr>`
    : `<tr><td>${r[0]}</td><td>${r[1].map(k => `<kbd>${esc(k)}</kbd>`).join(' ')}</td></tr>`).join('')}</tbody></table>`;
}
function openHelp() {
  const d = $('#help');
  d.innerHTML = `<header><h2>Atajos de teclado</h2><button type="button" class="btn btn-ghost btn-icon" data-close aria-label="Cerrar">${icon('x')}</button></header>${shortcutsTable()}`;
  $('[data-close]', d).onclick = () => d.close();
  d.showModal();
}

function setTheme(v) {
  S.settings.theme = v;
  document.documentElement.dataset.theme = v;
  save();
  render();
}
