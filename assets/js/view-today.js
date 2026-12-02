/* Ritmo — vista Hoy: la ruta del día */
'use strict';

const CAPTURE_HINT = '<span><span class="hint-ex">Ejemplo: «Llamar a Laura mañana 3pm #trabajo !alta». </span>Entiende fechas, horas, <code>#etiquetas</code> y <code>!prioridad</code>; sin fecha, va para hoy.</span>';

function taskMeta(t, opts = {}) {
  const out = [];
  const st = statusById(t.status);
  if (opts.status !== false && st.group === 'doing') out.push(`<span class="chip c-${st.color}"><span class="dot"></span>${esc(st.name)}</span>`);
  if (isRepeat(t)) out.push(`<span class="bd" title="${esc(repeatText(t))}">${icon('habits')}${esc(repeatText(t).split(' · ')[0])}</span>`);
  if (t.blocked) out.push(`<span class="chip chip-danger">${icon('block')}Bloqueada</span>`);
  if (opts.date && t.date) {
    const late = isOverdue(t);
    out.push(`<span class="bd ${late ? 'bd-danger' : ''}">${icon('calendar')}${esc(fmtRel(t.date))}${t.start ? ' · ' + esc(fmtTime(t.start)) : ''}</span>`);
  }
  if (t.priority > 1) { const p = prioOf(t.priority); out.push(`<span class="bd ${t.priority === 4 ? 'bd-danger' : t.priority === 3 ? 'bd-warn' : ''}">${icon('flag')}${p.name}</span>`); }
  (t.labels || []).forEach(id => { const l = labelById(id); if (l) out.push(`<span class="chip c-${l.color}"><span class="dot"></span>${esc(l.name)}</span>`); });
  const cl = t.checklist || [];
  if (cl.length) { const n = cl.filter(c => c.done).length; out.push(`<span class="bd ${n === cl.length ? 'bd-ok' : ''}">${icon('checklist')}${n}/${cl.length}</span>`); }
  if ((t.links || []).length) out.push(`<span class="bd">${icon('link')}${t.links.length}</span>`);
  if (t.notes && opts.notes !== false) out.push(`<span class="bd" title="Tiene notas">${icon('notes')}</span>`);
  return out.length ? `<div class="meta">${out.join('')}</div>` : '';
}

function stationBtn(t, size = '') {
  const done = isDone(t);
  return `<button type="button" class="station ${size} c-${taskColor(t)} ${done ? 'is-done' : ''} ${ui.flash === t.id ? 'flash' : ''}" data-a="task-toggle" data-id="${t.id}" ${t._occ ? `data-occ="${t._occ}"` : ''} aria-pressed="${done}" aria-label="${done ? 'Marcar como pendiente' : 'Marcar como hecha'}: ${esc(t.title)}">${icon('check')}</button>`;
}

/* ================= Hoy en el celular: limpio, una sola pregunta ("¿qué toca hoy?") ================= */
const isPhone = () => matchMedia('(max-width: 640px)').matches;
const LABEL_ICON = { l_work: 'board', l_personal: 'heart', l_health: 'dumbbell', l_study: 'book', l_home: 'home' };
function taskIcon(x) {
  const id = (x.labels || [])[0];
  return LABEL_ICON[id] || (id ? 'tag' : 'checklist');
}
function viewTodayMobile() {
  const t = todayS();
  if (!ui.mday) ui.mday = t;
  const sel = ui.mday, d = pd(sel);
  const week = weekDays(weekStartS(sel));
  const list = tasksOn(sel)
    .sort((a, b) => (a.start ? 0 : 1) - (b.start ? 0 : 1) || byStart(a, b));
  const done = list.filter(isDone).length;
  const nextId = (list.find(x => !isDone(x)) || {}).id;
  const isToday = sel === t;

  // Un único aviso, solo si aporta: atrasadas, o lo siguiente con hora
  let banner = '';
  if (isToday) {
    const late = S.tasks.filter(isOverdue).length;
    const nm = nowMin();
    const nxt = list.find(x => !isDone(x) && x.start && toMin(endOf(x)) > nm);
    if (late) banner = `<button type="button" class="mt-banner" data-a="m-late"><span class="mt-bell">${icon('flag')}</span><span>${late === 1 ? 'Tienes 1 tarea de días anteriores' : `Tienes ${late} tareas de días anteriores`}</span>${icon('chevR')}</button>`;
    else if (nxt) {
      const now = toMin(nxt.start) <= nm;
      banner = `<button type="button" class="mt-banner" data-a="task-open" data-id="${nxt.id}"><span class="mt-bell">${icon('clock')}</span><span>${now ? 'Ahora' : 'En ' + fmtDur(toMin(nxt.start) - nm)}: ${esc(nxt.title)}</span>${icon('chevR')}</button>`;
    }
  }

  const items = list.map((x, i) => {
    const dn = isDone(x);
    return `<li class="mt-item ${dn ? 'is-done' : ''} ${x.id === nextId ? 'is-next' : ''}">
      <button type="button" class="mt-num" data-a="task-toggle" data-id="${x.id}" ${x._occ ? `data-occ="${x._occ}"` : ''} aria-label="${dn ? 'Marcar como pendiente' : 'Marcar como hecha'}: ${esc(x.title)}">${dn ? icon('check') : i + 1}</button>
      <button type="button" class="mt-card" data-a="task-open" data-id="${x.id}" ${x._occ ? `data-occ="${x._occ}"` : ''}>
        <span class="mt-ico">${icon(taskIcon(x))}</span>
        <span class="mt-t">${esc(x.title)}</span>
        <span class="mt-time">${x.start ? fmtTime(x.start) : 'Sin hora'}</span>
      </button>
    </li>`;
  }).join('');

  const habits = isToday ? activeHabits().filter(h => habitDueOn(h, t)) : [];
  const hDone = habits.filter(h => ['done', 'min'].includes(hState(h, t))).length;

  return `<div class="mt">
    <header class="mt-top">
      <div class="mt-head">
        <h1>${cap(DAYS[d.getDay()])} ${d.getDate()}, ${d.getFullYear()}</h1>
        <div class="mt-acts">
          <button type="button" class="mt-ic" data-a="palette" aria-label="Buscar">${icon('search')}</button>
          <a class="mt-ic" href="#/calendario" aria-label="Abrir calendario">${icon('calendar')}</a>
        </div>
      </div>
      <div class="mt-week" role="tablist" aria-label="Días de la semana">${week.map(k => {
        const kd = pd(k), has = tasksOn(k).some(x => !isDone(x));
        return `<button type="button" role="tab" aria-selected="${k === sel}" class="mt-day ${k === sel ? 'is-sel' : ''} ${k === t ? 'is-today' : ''}" data-a="mday" data-date="${k}"><span>${cap(DAY3[kd.getDay()])}</span><b>${kd.getDate()}</b><i class="${has ? 'on' : ''}"></i></button>`;
      }).join('')}</div>
      ${banner}
    </header>
    <section class="mt-sec" aria-labelledby="mtTitle">
      <div class="mt-sh">
        <div><h2 id="mtTitle">${isToday ? 'Tareas de hoy' : sel === addDaysS(t, 1) ? 'Tareas de mañana' : 'Tareas del ' + DAYS[d.getDay()]}</h2>${list.length ? `<p>${done} de ${list.length} hechas</p>` : ''}</div>
        <button type="button" class="mt-new" data-a="m-new">${icon('plus')}Nueva</button>
      </div>
      ${list.length ? `<ol class="mt-list">${items}</ol>`
        : `<div class="mt-empty"><b>${isToday ? 'Tu día está libre' : 'Nada planeado'}</b><span>Toca «Nueva» para agregar lo primero que quieras hacer.</span></div>`}
    </section>
    ${habits.length ? `<section class="mt-sec" aria-labelledby="mtHab">
      <div class="mt-sh"><div><h2 id="mtHab">Hábitos</h2><p>${hDone} de ${habits.length} hechos</p></div></div>
      <ul class="mt-habits">${habits.map(h => `<li class="c-${h.color} ${okState(hState(h, t)) ? 'is-done' : ''}">${habitStation(h, t, 'lg')}<button type="button" class="mt-hname" data-a="h-open" data-id="${h.id}">${esc(h.name)}${h.kind === 'count' ? `<small>${(hEntry(h, t) || {}).n || 0}/${h.target} ${esc(h.unit)}</small>` : ''}</button></li>`).join('')}</ul>
    </section>` : ''}
  </div>`;
}

function viewToday() {
  if (isPhone()) return viewTodayMobile();
  const t = todayS();
  const mine = tasksOn(t);
  const timed = mine.filter(x => x.start).sort(byStart);
  const untimed = mine.filter(x => !x.start).sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || b.priority - a.priority || a.order - b.order);
  const pendingTasks = mine.filter(x => !isDone(x)).length;
  const hp = dayHabitProgress(t);
  const pendingHabits = hp.total - hp.done;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  let summary;
  if (!mine.length && !hp.total) summary = 'Tu día está libre. Escribe abajo lo primero que quieras hacer.';
  else if (!pendingTasks && !pendingHabits) summary = 'Completaste todo lo de hoy. Buen ritmo.';
  else summary = `Te ${pendingTasks + pendingHabits === 1 ? 'queda' : 'quedan'} ${[pendingTasks ? plural(pendingTasks, 'tarea', 'tareas') : '', pendingHabits ? plural(pendingHabits, 'hábito', 'hábitos') : ''].filter(Boolean).join(' y ')} por hoy.`;

  const d = pd(t);
  const fresh = (d.getDay() === S.settings.weekStart || d.getDate() === 1) && S.settings.freshSeen !== t;
  const freshMsg = d.getDate() === 1 ? `Empieza ${MONTHS[d.getMonth()]}.` : 'Empieza una semana nueva.';

  return `
  <header class="vhead">
    <div><h1>${esc(fmtLong(t))}</h1><p>${greet}. ${esc(summary)}</p></div>
    <div class="toolbar"><a class="btn" href="#/calendario">${icon('calendar')}Ver semana</a></div>
  </header>
  <form class="capture" data-form="capture" autocomplete="off">
    <label class="capture-box">${icon('plus')}<span class="sr">Nueva tarea</span>
      <input id="capture" name="q" value="${esc(ui.capture)}" placeholder="${innerWidth < 640 ? 'Añade una tarea…' : 'Añade una tarea: «Llamar a Laura mañana 3pm #trabajo !alta»'}">
      <button class="btn btn-primary" type="submit">Añadir</button>
    </label>
    <div class="capture-hints" id="captureHints">${ui.capture ? quickChips(parseQuick(ui.capture)) : CAPTURE_HINT}</div>
  </form>
  ${fresh ? `<div class="fresh">${icon('flag')}<p><b>${freshMsg}</b> Es un buen momento para revisar lo pendiente en el tablero y ajustar tus hábitos.</p><a class="btn btn-sm" href="#/tablero">Revisar tablero</a><button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="fresh-dismiss" aria-label="Ocultar aviso">${icon('x')}</button></div>` : ''}
  <div class="today">
    <div>
      ${nowPlate(timed)}
      <section class="panel" aria-labelledby="routeH">
        <div class="panel-h"><h2 id="routeH">Ruta del día</h2><div class="meta">${mine.length ? `${plural(mine.length, 'parada', 'paradas')} · ${plural(mine.filter(isDone).length, 'hecha', 'hechas')}` : ''}</div></div>
        ${routeHTML(timed, untimed)}
      </section>
    </div>
    <div>
      ${habitsTodayHTML(t)}
      ${pendingPanelHTML(t)}
    </div>
  </div>`;
}

function plateLabels(x) {
  return (x.labels || []).map(labelById).filter(Boolean).map(l => `<span class="chip c-${l.color}"><span class="dot"></span>${esc(l.name)}</span>`).join('');
}
function nowPlate(timed) {
  const nm = nowMin(), t = todayS();
  const open = timed.filter(x => !isDone(x));
  const current = open.find(x => toMin(x.start) <= nm && toMin(endOf(x)) > nm);
  const next = open.find(x => toMin(x.start) > nm && x !== current);
  if (!current && !next) {
    const late = open.filter(x => !x._occ && toMin(endOf(x)) <= nm);
    let ahead = null;
    for (let i = 1; i <= 14 && !ahead; i++) ahead = tasksOn(addDaysS(t, i)).filter(x => x.start && !isDone(x)).sort(byStart)[0] || null;
    const lateBlock = late.length ? `<p class="plate-note">${plural(late.length, 'bloque de hoy quedó', 'bloques de hoy quedaron')} sin marcar.</p>
      <div class="plate-actions"><button type="button" class="btn btn-primary btn-sm" data-a="late-done">${icon('check')}Marcar ${late.length === 1 ? 'como hecho' : 'como hechos'}</button><button type="button" class="btn btn-sm" data-a="late-tomorrow">${icon('arrowR')}Pasar a mañana</button></div>` : '';
    if (ahead) {
      const mins = diffDays(ahead.date, t) * 1440 + toMin(ahead.start) - nm;
      const count = mins < 1440 ? fmtDur(mins) : plural(Math.round(mins / 1440), 'día', 'días');
      return `<section class="plate c-${taskColor(ahead)}" aria-label="Siguiente bloque">
        <div class="plate-row"><div style="min-width:0">
          <div class="plate-head"><span class="plate-badge">Siguiente</span><button type="button" class="plate-title" data-a="task-open" data-id="${ahead.id}">${esc(ahead.title)}</button></div>
          <div class="plate-sub"><span class="num">${esc(fmtRel(ahead.date))} · ${fmtTime(ahead.start)} – ${fmtTime(endOf(ahead))}</span>${plateLabels(ahead)}</div>
        </div><div class="plate-count"><b>${count}</b><span>para empezar</span></div></div>
        ${lateBlock}
      </section>`;
    }
    return `<section class="plate" aria-label="Ahora">
      <div class="plate-head"><span class="plate-badge">Ahora</span><span class="plate-title">Sin bloques con hora por delante</span></div>
      ${late.length ? lateBlock : '<p class="plate-note">Escribe una hora al crear una tarea, por ejemplo «Gimnasio 6pm», y aparecerá aquí.</p>'}
    </section>`;
  }
  const main = current || next;
  const c = taskColor(main);
  const s = toMin(main.start), e = toMin(endOf(main));
  const count = current ? { n: fmtDur(e - nm), l: 'restantes' } : { n: fmtDur(s - nm), l: 'para empezar' };
  const after = current ? next : open.find(x => toMin(x.start) > toMin(main.start) && x !== main);
  return `<section class="plate c-${c}" aria-label="${current ? 'Ahora' : 'Siguiente bloque'}">
    <div class="plate-row">
      <div style="min-width:0">
        <div class="plate-head"><span class="plate-badge">${current ? 'Ahora' : 'Siguiente'}</span><button type="button" class="plate-title" data-a="task-open" data-id="${main.id}" ${main._occ ? `data-occ="${main._occ}"` : ''}>${esc(main.title)}</button></div>
        <div class="plate-sub"><span class="num">${fmtTime(main.start)} – ${fmtTime(endOf(main))}</span>${plateLabels(main)}</div>
      </div>
      <div class="plate-count"><b>${count.n}</b><span>${count.l}</span></div>
    </div>
    ${current ? `<div class="plate-track"><i style="width:${clamp(Math.round((nm - s) / (e - s) * 100), 2, 100)}%"></i></div>` : ''}
    <div class="plate-actions">
      ${current ? `<button type="button" class="btn btn-primary btn-sm" data-a="task-toggle" data-id="${main.id}" ${main._occ ? `data-occ="${main._occ}"` : ''}>${icon('check')}Marcar hecha</button>` : ''}
      <button type="button" class="btn btn-sm" data-a="task-open" data-id="${main.id}" ${main._occ ? `data-occ="${main._occ}"` : ''}>Ver detalle</button>
    </div>
    ${after ? `<div class="plate-next"><span class="station c-${taskColor(after)}"></span>Luego <span class="num">${fmtTime(after.start)}</span><button type="button" data-a="task-open" data-id="${after.id}">${esc(after.title)}</button></div>` : ''}
  </section>`;
}

function routeHTML(timed, untimed) {
  if (!timed.length && !untimed.length) {
    return `<div class="route-empty"><div class="rtime num">${fmtTime(fromMin(nowMin() - nowMin() % 30))}</div><div class="rline"><span class="rnow-dot"></span></div>
      <div class="rbody"><b>Todavía no hay paradas hoy.</b>Cada tarea de hoy es una parada en esta línea. Las que tienen hora se ordenan solas y la marca roja te dice dónde vas.</div></div>`;
  }
  const nm = nowMin();
  let html = '';
  if (timed.length) {
    const rows = [];
    let nowAt = timed.findIndex(x => toMin(x.start) > nm);
    if (nowAt === -1) nowAt = timed.length;
    timed.forEach((x, i) => { if (i === nowAt) rows.push({ now: true }); rows.push({ t: x, past: i < nowAt }); });
    if (nowAt === timed.length) rows.push({ now: true });
    html += rows.map((r, i) => {
      const pos = `${i === 0 ? 'is-first' : ''} ${i === rows.length - 1 ? 'is-last' : ''}`;
      if (r.now) return `<div class="rnow ${pos}" aria-label="Hora actual"><div class="rtime num">${fmtTime(fromMin(nm))}</div><div class="rline"><span class="rnow-dot"></span></div><div class="rnow-rule">Estás aquí</div></div>`;
      const x = r.t, before = rows[i + 1] && rows[i + 1].now;
      return `<div class="rstop ${pos} ${r.past ? 'is-past' : ''} ${isDone(x) ? 'is-done' : ''} ${before ? 'before-now' : ''}">
        <div class="rtime num">${fmtTime(x.start)}<small>${fmtTime(endOf(x))}</small></div>
        <div class="rline">${stationBtn(x)}</div>
        <div class="rbody"><button type="button" class="rtitle" data-a="task-open" data-id="${x.id}" ${x._occ ? `data-occ="${x._occ}"` : ''}>${esc(x.title)}</button>${taskMeta(x)}</div>
      </div>`;
    }).join('');
  }
  if (untimed.length) {
    html += `<div class="rgroup">Sin hora</div>` + untimed.map(x => `
      <div class="unt ${isDone(x) ? 'is-done' : ''}">
        <div class="rline">${stationBtn(x)}</div>
        <div class="rbody"><button type="button" class="rtitle" data-a="task-open" data-id="${x.id}" ${x._occ ? `data-occ="${x._occ}"` : ''}>${esc(x.title)}</button>${taskMeta(x)}</div>
      </div>`).join('');
  }
  return `<div class="daylist">${html}</div>`;
}

function habitStation(h, d, size = '') {
  const st = hState(h, d);
  const e = hEntry(h, d);
  const cls = { done: 'is-done', min: 'is-min', skip: 'is-skip', miss: 'is-miss', partial: 'is-partial', future: 'is-future', todo: '', opt: 'is-opt', off: '' }[st] || '';
  const label = { done: 'hecho', min: 'versión mínima', skip: 'saltado', miss: 'no se hizo', partial: 'en progreso', future: 'pendiente', todo: 'pendiente', opt: 'opcional' }[st] || '';
  const disabled = d > todayS() || st === 'off';
  const flash = ui.flash === h.id + d ? 'flash' : '';
  return `<button type="button" class="station ${size} c-${h.color} ${cls} ${flash}" data-a="h-toggle" data-id="${h.id}" data-date="${d}" ${disabled ? 'disabled' : ''} aria-label="${esc(h.name)}, ${fmtRel(d)}: ${label}. Clic para ${st === 'done' || st === 'min' || st === 'skip' ? 'deshacer' : 'completar'}" title="${esc(h.name)} · ${fmtRel(d)} · ${label}">${icon('check')}${h.kind === 'count' && e && e.n && st !== 'done' ? `<span class="station-n">${e.n}</span>` : ''}</button>`;
}

function habitsTodayHTML(t) {
  const list = activeHabits().filter(h => habitDueOn(h, t));
  if (!S.habits.length) {
    return `<section class="panel" aria-labelledby="habH">
      <div class="panel-h"><h2 id="habH">Hábitos de hoy</h2></div>
      <div class="empty"><b>Empieza con un hábito pequeño.</b><p>Ánclalo a algo que ya haces («después del café…») y define una versión mínima para los días difíciles.</p>
      <div class="templates">${HABIT_TEMPLATES.slice(0, 4).map((tp, i) => `<button type="button" class="tpl c-${tp.color}" data-a="h-tpl" data-i="${i}"><span class="hbadge">${icon(tp.icon)}</span>${esc(tp.name)}</button>`).join('')}</div>
      <a class="btn btn-sm" href="#/habitos">Ver todos los hábitos</a></div>
    </section>`;
  }
  const done = list.filter(h => ['done', 'min'].includes(hState(h, t))).length;
  const skipped = list.filter(h => hState(h, t) === 'skip').length;
  const total = list.length - skipped;
  const dots = total <= 12 ? `<div class="progress-line" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div>` : '';
  const groups = PARTS.map(p => {
    const hs = list.filter(h => h.part === p.id);
    if (!hs.length) return '';
    return `<div class="sub-h"><span>${icon(p.icon)}${p.name}</span></div>` + hs.map(h => habitRowToday(h, t)).join('');
  }).join('');
  return `<section class="panel" aria-labelledby="habH">
    <div class="panel-h"><h2 id="habH">Hábitos de hoy</h2><div class="meta"><span class="num" style="font-size:var(--t-md);color:var(--ink-2)">${done}/${total}</span>${dots}</div></div>
    <div class="hlist">${groups || '<div class="empty"><p>Hoy no tienes hábitos programados.</p></div>'}</div>
  </section>`;
}

function habitRowToday(h, t) {
  const st = hState(h, t);
  const stats = hStats(h);
  const e = hEntry(h, t);
  let sub = '';
  if (st === 'skip') sub = 'Saltado hoy. No cuenta en contra.';
  else if (st === 'min') sub = `Versión mínima: ${h.minVersion || 'hecha'}`;
  else if (stats.atRisk && !okState(st) && h.freq.type !== 'weekly') sub = '';
  else if (h.freq.type === 'weekly' && stats.week) sub = `${stats.week.cnt} de ${stats.week.target} esta semana${h.when ? ' · ' + h.when : ''}`;
  else if (h.when) sub = `${h.when} → ${h.then || h.name.toLowerCase()}`;
  else sub = freqText(h);
  const risk = stats.atRisk && !okState(st) && h.freq.type !== 'weekly';
  const side = h.kind === 'count'
    ? `<div class="stepper"><button type="button" data-a="h-dec" data-id="${h.id}" aria-label="Restar uno">${icon('minus')}</button><span>${(e && e.n) || 0}/${h.target}</span><button type="button" data-a="h-inc" data-id="${h.id}" aria-label="Sumar uno">${icon('plus')}</button></div>`
    : (stats.cur ? `<span class="streak" title="Racha actual: ${plural(stats.cur, stats.unit === 'sem' ? 'semana' : 'día', stats.unit === 'sem' ? 'semanas' : 'días')}">${stats.cur}<small>${stats.unit === 'sem' ? 'sem' : 'd'}</small></span>` : '');
  return `<div class="hrow c-${h.color} ${okState(st) ? 'is-done' : ''}">
    ${habitStation(h, t, 'lg')}
    <div class="hbody"><button type="button" class="htitle" data-a="h-open" data-id="${h.id}">${icon(h.icon)}<span>${esc(h.name)}</span></button>
      ${risk ? `<div class="hsub risk">${riskText(h, t)}${h.minVersion ? ` Mínimo: ${esc(h.minVersion)}.` : ''}</div>` : `<div class="hsub">${esc(sub)}</div>`}</div>
    <div class="hside">${side}<button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="h-menu" data-id="${h.id}" data-date="${t}" aria-label="Más opciones de ${esc(h.name)}">${icon('more')}</button></div>
  </div>`;
}

function riskText(h, t) {
  let last = null;
  for (let i = 1; i <= 7; i++) { const x = addDaysS(t, -i); if (x < h.start) break; if (hScheduled(h, x)) { last = x; break; } }
  const when = !last ? 'La última vez' : last === addDaysS(t, -1) ? 'Ayer' : `El ${DAYS[pd(last).getDay()]}`;
  return `${when} no se hizo: recupéralo hoy para no fallar dos veces.`;
}

function pendingPanelHTML(t) {
  const overdue = S.tasks.filter(isOverdue).sort(byDateStart);
  const doing = S.tasks.filter(x => !isRepeat(x) && groupOf(x) === 'doing' && x.date !== t && !isOverdue(x)).sort(byOrder).slice(0, 6);
  const soon = S.tasks.filter(x => !isRepeat(x) && x.date > t && x.date <= addDaysS(t, 7) && !isDone(x)).sort(byDateStart).slice(0, 6);
  const undated = S.tasks.filter(x => !x.date && groupOf(x) === 'todo').length;
  if (!overdue.length && !doing.length && !soon.length) {
    return `<section class="panel" aria-labelledby="pendH"><div class="panel-h"><h2 id="pendH">Lo que viene</h2></div>
      <div class="empty"><p>Nada vencido ni en curso. Los próximos 7 días están despejados${undated ? ` y tienes ${plural(undated, 'tarea', 'tareas')} sin fecha en el tablero` : ''}.</p><a class="btn btn-sm" href="#/tablero">Abrir tablero</a></div></section>`;
  }
  const row = (x, when, late) => `<div class="mini">${stationBtn(x, 'sm')}<div class="mini-b"><button type="button" class="rtitle" data-a="task-open" data-id="${x.id}" ${x._occ ? `data-occ="${x._occ}"` : ''}>${esc(x.title)}</button>${taskMeta(x, { notes: false })}</div><div class="mini-when ${late ? 'late' : ''}">${when}</div></div>`;
  return `<section class="panel" aria-labelledby="pendH">
    <div class="panel-h"><h2 id="pendH">Lo que viene</h2>${overdue.length > 1 ? `<button type="button" class="btn btn-sm" data-a="overdue-all">Mover vencidas a hoy</button>` : ''}</div>
    ${overdue.length ? `<div class="sub-h" style="color:var(--danger)"><span>${icon('alert')}Vencidas</span></div>${overdue.map(x => `<div class="mini">${stationBtn(x, 'sm')}<div class="mini-b"><button type="button" class="rtitle" data-a="task-open" data-id="${x.id}" ${x._occ ? `data-occ="${x._occ}"` : ''}>${esc(x.title)}</button>${taskMeta(x, { notes: false })}</div><div class="mini-when late">${esc(fmtRel(x.date))}</div><button type="button" class="btn btn-sm" data-a="to-today" data-id="${x.id}">Hoy</button></div>`).join('')}` : ''}
    ${doing.length ? `<div class="sub-h"><span>${icon('status')}En curso</span><a href="#/tablero" class="btn btn-ghost btn-sm">Tablero</a></div>${doing.map(x => row(x, x.date ? esc(fmtRel(x.date)) : '')).join('')}` : ''}
    ${soon.length ? `<div class="sub-h"><span>${icon('calendar')}Próximos 7 días</span></div>${soon.map(x => row(x, `${esc(fmtRel(x.date))}${x.start ? '<br>' + fmtTime(x.start) : ''}`)).join('')}` : ''}
    <div style="height:8px"></div>
  </section>`;
}

function afterToday() {
  const inp = $('#capture');
  if (!inp) return;
  inp.addEventListener('input', () => {
    ui.capture = inp.value;
    $('#captureHints').innerHTML = inp.value.trim() ? (quickChips(parseQuick(inp.value)) || '<span>Se creará para hoy, sin hora.</span>') : CAPTURE_HINT;
  });
}
function submitCapture(form) {
  const inp = $('#capture', form);
  const p = parseQuick(inp.value);
  if (!p.title) { inp.focus(); return; }
  const t = createTask({ title: p.title, date: p.date || todayS(), start: p.start, end: p.end, labels: p.labels, priority: p.priority ?? 0, repeat: p.repeat });
  ui.capture = '';
  ui.flash = null;
  render();
  const again = $('#capture'); if (again) again.focus();
  toast(`Añadida${t.date === todayS() ? ' a hoy' : ' · ' + fmtRel(t.date)}${t.start ? ' a las ' + fmtTime(t.start) : ''}`, { label: 'Abrir', fn: () => openTask(t.id) });
}
