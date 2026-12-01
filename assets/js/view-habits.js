/* Ritmo — Hábitos: cada hábito es una línea; cada día, una estación */
'use strict';

function viewHabits() {
  const hs = activeHabits();
  const archived = S.habits.filter(h => h.archived);
  const t = todayS();
  if (ui.hEnd > t) ui.hEnd = t;
  const days = Array.from({ length: 7 }, (_, i) => addDaysS(ui.hEnd, i - 6));
  const isCurWeek = ui.hEnd === t;
  const a = pd(days[0]), b = pd(days[6]);
  const range = a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${MON3[b.getMonth()]}` : `${fmtDay(days[0])} – ${fmtDay(days[6])}`;
  const head = `<header class="vhead">
    <div><h1>Hábitos</h1><p>Una falla no rompe la línea; dos seguidas sí. En días difíciles, haz la versión mínima.</p></div>
    <div class="toolbar">
      ${hs.length ? `<button type="button" class="btn btn-icon" data-a="hweek" data-v="-1" aria-label="7 días antes">${icon('chevL')}</button>
      <button type="button" class="btn" data-a="hweek" data-v="0" ${isCurWeek ? 'disabled' : ''}>Hasta hoy</button>
      <button type="button" class="btn btn-icon" data-a="hweek" data-v="1" aria-label="7 días después" ${isCurWeek ? 'disabled' : ''}>${icon('chevR')}</button>` : ''}
      <button type="button" class="btn btn-primary" data-a="h-new">${icon('plus')}Nuevo hábito</button>
    </div>
  </header>`;
  if (!hs.length) return head + habitsEmptyHTML(archived);

  // resumen de la semana visible
  let ok = 0, tot = 0;
  days.filter(d => d <= t).forEach(d => { const p = dayHabitProgress(d); ok += p.done; tot += p.total; });
  const stats = hs.map(h => hStats(h));
  const risk = hs.filter((h, i) => stats[i].atRisk && h.freq.type !== 'weekly' && !okState(hState(h, t))).length;
  const avg = Math.round(stats.reduce((s, x) => s + x.strength, 0) / stats.length);

  const header = `<div class="hh">Hábito · ${esc(range)}</div>` + days.map(d => `<div class="hh ${d === t ? 'is-today' : ''}">${DAY3[pd(d).getDay()]}<b>${pd(d).getDate()}</b></div>`).join('') + `<div class="hh hh-x" style="text-align:left;padding-left:8px">Fuerza</div><div class="hh hh-x" style="text-align:left;padding-left:12px">Racha</div>`;
  const body = PARTS.map(p => {
    const list = hs.filter(h => h.part === p.id);
    if (!list.length) return '';
    return `<div class="hgroup">${icon(p.icon)}${p.name}</div>` + list.map(h => habitLineHTML(h, days, stats[hs.indexOf(h)])).join('');
  }).join('');

  return head + `
  <div class="hab-summary" aria-label="Resumen de la semana">
    <span><b>${tot ? Math.round(ok / tot * 100) : 0} %</b> cumplido en ${isCurWeek ? 'los últimos 7 días' : 'esos 7 días'}</span>
    <span><b>${avg} %</b> fuerza media</span>
    ${risk ? `<span class="chip chip-warn">${icon('alert')}${plural(risk, 'hábito', 'hábitos')} para recuperar hoy</span>` : `<span class="chip chip-ok">${icon('check')}Ninguno en riesgo</span>`}
  </div>
  <section class="panel hweek" aria-label="Semana de hábitos">
    <div class="hgrid" role="grid">${header}${body}</div>
    <div class="legend" aria-label="Leyenda">
      <span><i class="station sm c-green is-done"></i>Hecho</span>
      <span><i class="station sm c-green is-min"></i>Versión mínima</span>
      <span><i class="station sm c-green is-skip"></i>Saltado (no cuenta)</span>
      <span><i class="station sm c-green is-miss"></i>No se hizo</span>
      <span><i class="lg-line c-green" style="background:var(--c)"></i>Línea continua</span>
      <span><i class="lg-line c-green" style="background:repeating-linear-gradient(90deg,var(--c) 0 5px,transparent 5px 9px)"></i>Una falla: la línea sigue</span>
      <span>Clic: marcar · Clic derecho: más opciones</span>
    </div>
  </section>
  ${archived.length ? `<section class="panel" aria-label="Archivados"><div class="sub-h"><span>${icon('archive')}Archivados</span></div><div class="archived-list">${archived.map(h => `<button type="button" class="tpl c-${h.color}" data-a="h-open" data-id="${h.id}"><span class="hbadge">${icon(h.icon)}</span>${esc(h.name)}</button>`).join('')}</div></section>` : ''}`;
}

/* Tipo de conexión entre dos estaciones consecutivas programadas */
function linkType(a, b) {
  if (b === 'future' || b === 'todo' || b === 'partial' || a === 'future') return 'pending';
  const okA = okState(a), okB = okState(b);
  if (okA && okB) return 'solid';
  if (!okA && !okB) return 'none';
  return 'dashed';
}
function habitLineHTML(h, days, st) {
  const t = todayS();
  const cells = [];
  if (h.freq.type === 'weekly') {
    days.forEach(d => {
      const w = weekInfo(h, weekStartS(d));
      const lt = w.met && !w.empty ? 'solid' : 'pending';
      const state = hState(h, d);
      const logged = ['done', 'min', 'skip', 'partial'].includes(state);
      const before = d < h.start;
      cells.push(`<div class="hcell c-${h.color}" data-hcell>${before ? '' : `<i class="hl hl-l t-${lt}"></i><i class="hl hl-r t-${lt}"></i>`}${before ? '' : (logged || d <= t ? habitStation(h, d) : '<i class="hoff"></i>')}</div>`);
    });
  } else {
    // estados en un rango amplio para conectar con estaciones fuera de la semana
    const from = addDaysS(days[0], -28), to = addDaysS(days[6], 28);
    const occ = [];
    for (let d = from; d <= to; d = addDaysS(d, 1)) if (hScheduled(h, d)) occ.push({ d, s: hState(h, d) });
    days.forEach(d => {
      if (d < h.start) { cells.push('<div class="hcell"></div>'); return; }
      const i = occ.findIndex(o => o.d === d);
      let left = 'none', right = 'none';
      if (i >= 0) {
        if (i > 0) left = linkType(occ[i - 1].s, occ[i].s);
        if (i < occ.length - 1) right = linkType(occ[i].s, occ[i + 1].s);
      } else {
        const prev = [...occ].reverse().find(o => o.d < d), next = occ.find(o => o.d > d);
        if (prev && next) left = right = linkType(prev.s, next.s);
      }
      const flashKey = ui.flash && ui.flash.startsWith(h.id) ? ui.flash.slice(h.id.length) : null;
      const fl = flashKey === d ? 'flash' : '';
      const fr = flashKey && flashKey === d ? 'flash' : '';
      cells.push(`<div class="hcell c-${h.color}" data-hcell><i class="hl hl-l t-${left} ${fl}"></i><i class="hl hl-r t-${right} ${fr}"></i>${i >= 0 ? habitStation(h, d) : '<i class="hoff" title="No programado"></i>'}</div>`);
    });
  }
  const plan = h.when ? `${h.when} → ${h.then || h.name.toLowerCase()}` : freqText(h);
  const weekly = h.freq.type === 'weekly' && st.week ? ` · ${st.week.cnt}/${st.week.target} esta semana` : '';
  return `<div class="hrow-line" role="row">
    <button type="button" class="hname c-${h.color}" data-a="h-open" data-id="${h.id}"><span class="hbadge">${icon(h.icon)}</span><span class="hname-t"><b>${esc(h.name)}</b><small>${esc(freqText(h) + weekly)}${h.when ? ' · ' + esc(plan) : ''}</small></span><span class="hname-st num">${st.strength} % · ${st.cur} ${st.unit === 'sem' ? 'sem' : 'd'}</span></button>
    ${cells.join('')}
    <div class="hstat c-${h.color}" title="Fuerza del hábito: sube con cada repetición y baja poco a poco con las fallas"><b>${st.strength} %</b><span class="meter"><i style="width:${st.strength}%"></i></span></div>
    <div class="hstreak" title="Racha (nunca falles dos veces)">${st.atRisk && h.freq.type !== 'weekly' && !okState(hState(h, t)) ? icon('alert') : ''}${st.cur}<small>${st.unit === 'sem' ? (st.cur === 1 ? 'semana' : 'semanas') : (st.cur === 1 ? 'día' : 'días')}</small></div>
  </div>`;
}

function habitsEmptyHTML(archived) {
  return `<section class="panel">
    <div class="method">
      <div><b>1 · Ánclalo</b><p>«Cuando termine el café, voy a meditar 10 minutos». Los planes «cuando–entonces» aumentan de forma notable la probabilidad de cumplir lo que te propones.</p></div>
      <div><b>2 · Hazlo pequeño</b><p>Define una versión mínima para los días malos. Mantener la constancia importa más que la intensidad.</p></div>
      <div><b>3 · Nunca falles dos veces</b><p>Una falla aislada no afecta la formación del hábito. La línea solo se corta si fallas dos veces seguidas.</p></div>
    </div>
    <div class="sub-h" style="border-top:1px solid var(--rule)"><span>Empieza con una plantilla</span></div>
    <div class="panel-b"><div class="templates">${HABIT_TEMPLATES.map((tp, i) => `<button type="button" class="tpl c-${tp.color}" data-a="h-tpl" data-i="${i}"><span class="hbadge">${icon(tp.icon)}</span>${esc(tp.name)}</button>`).join('')}</div></div>
    <div class="panel-f"><button type="button" class="btn btn-primary" data-a="h-new">${icon('plus')}Crear un hábito propio</button></div>
  </section>
  ${archived.length ? `<section class="panel" aria-label="Archivados"><div class="sub-h"><span>${icon('archive')}Archivados</span></div><div class="archived-list">${archived.map(h => `<button type="button" class="tpl c-${h.color}" data-a="h-open" data-id="${h.id}"><span class="hbadge">${icon(h.icon)}</span>${esc(h.name)}</button>`).join('')}</div></section>` : ''}`;
}

/* ---------- Detalle del hábito (panel lateral) ---------- */
function habitPeekHTML(h) {
  const st = hStats(h);
  const t = todayS();
  const weeks = 26;
  const start = addDaysS(weekStartS(t), -7 * (weeks - 1));
  let heat = '';
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDaysS(start, i);
    let c = 'none';
    if (d <= t && d >= h.start) {
      const s = hState(h, d);
      c = { done: 'done', min: 'min', skip: 'skip', miss: 'miss', partial: 'partial', todo: 'off', opt: 'off', off: 'off' }[s] || 'none';
    }
    heat += `<i class="${c} ${d === t ? 'is-today' : ''}" title="${fmtDay(d)}"></i>`;
  }
  const to66 = Math.min(66, st.total);
  return `
  <div class="peek-top">
    <div class="peek-crumb">${icon('habits')}Hábito${h.archived ? ' · archivado' : ''}</div>
    <button type="button" class="btn btn-sm" data-a="h-edit" data-id="${h.id}">${icon('edit')}Editar</button>
    <button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="h-archive" data-id="${h.id}" aria-label="${h.archived ? 'Restaurar hábito' : 'Archivar hábito'}" title="${h.archived ? 'Restaurar' : 'Archivar'}">${icon(h.archived ? 'undo' : 'archive')}</button>
    <button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="h-delete" data-id="${h.id}" aria-label="Eliminar hábito" title="Eliminar">${icon('trash')}</button>
    <button type="button" class="btn btn-ghost btn-sm btn-icon peek-close" data-a="peek-close" aria-label="Cerrar panel" title="Cerrar (Esc)">${icon('x')}</button>
  </div>
  <div class="peek-body c-${h.color}">
    <div class="hd-head"><span class="hbadge">${icon(h.icon)}</span><div><h2>${esc(h.name)}</h2><p>${esc(freqText(h))} · ${esc(PARTS.find(p => p.id === h.part).name)}${h.kind === 'count' ? ` · meta ${h.target} ${esc(h.unit)}` : ''}</p></div></div>
    ${h.when ? `<div class="signplate"><span class="caps">Plan</span><b>${esc(cap(h.when))}</b>, ${esc(h.then || 'lo hago')}.</div>` : `<div class="signplate soft"><span class="caps">Plan</span>Sin plan «cuando–entonces». <button type="button" class="btn btn-sm" data-a="h-edit" data-id="${h.id}" style="margin-left:6px">Añadir plan</button></div>`}
    ${h.minVersion ? `<div class="signplate soft"><span class="caps">Versión mínima</span><b>${esc(h.minVersion)}</b></div>` : ''}
    ${h.why ? `<div class="signplate soft"><span class="caps">Por qué</span>${esc(h.why)}</div>` : ''}
    <div class="stats">
      <div><b>${st.strength} %</b><span>Fuerza</span></div>
      <div><b>${st.cur}</b><span>Racha actual (${st.unit === 'sem' ? 'semanas' : 'días'})</span></div>
      <div><b>${st.best}</b><span>Mejor racha</span></div>
      <div><b>${st.rate == null ? '—' : st.rate + ' %'}</b><span>${h.freq.type === 'weekly' ? 'Últimas 4 semanas' : 'Últimos 30 días'}</span></div>
      <div><b>${st.total}</b><span>Repeticiones</span></div>
      <div><b>${diffDays(t, h.start) + 1}</b><span>Días desde que empezó</span></div>
    </div>
    <div class="auto66">
      <div class="sec-h" style="margin:22px 0 0">Camino a la automaticidad <span>${to66}/66</span></div>
      <span class="meter"><i style="width:${Math.round(to66 / 66 * 100)}%"></i></span>
      <p>En un estudio del University College London, un hábito tardó en promedio 66 días en volverse automático, con un rango de 18 a 254. Úsalo como referencia, no como meta.</p>
    </div>
    <div class="sec-h">Últimas 26 semanas</div>
    <div class="heat" aria-label="Mapa de calor de las últimas 26 semanas">${heat}</div>
    <div class="heat-legend"><span><i style="background:var(--c)"></i>Hecho</span><span><i style="background:var(--c-mid)"></i>Mínimo o parcial</span><span><i style="background:repeating-linear-gradient(45deg,var(--rule-2) 0 2px,transparent 2px 4px)"></i>Saltado</span><span><i style="background:color-mix(in oklab,var(--danger) 22%,var(--panel))"></i>No se hizo</span></div>
  </div>`;
}

/* ---------- Editor de hábitos ---------- */
function habitEditorHTML(h, tplIndex) {
  const isNew = !h;
  const tpl = tplIndex != null ? HABIT_TEMPLATES[tplIndex] : null;
  const v = { ...habitDefaults(), ...(tpl || {}), ...(h || {}) };
  if (tpl && tpl.freq) v.freq = { ...v.freq, ...tpl.freq };
  const f = v.freq;
  const days = dowOrder();
  return `
  <div class="peek-top">
    <div class="peek-crumb">${icon('habits')}${isNew ? 'Nuevo hábito' : 'Editar hábito'}</div>
    <button type="button" class="btn btn-ghost btn-sm btn-icon peek-close" data-a="peek-close" aria-label="Cerrar panel" title="Cerrar (Esc)">${icon('x')}</button>
  </div>
  <form class="peek-body form-grid" data-form="habit" data-id="${h ? h.id : ''}" autocomplete="off">
    ${isNew && !tpl ? `<div class="field"><span>Plantillas</span><div class="templates">${HABIT_TEMPLATES.map((tp, i) => `<button type="button" class="tpl c-${tp.color}" data-a="h-tpl" data-i="${i}"><span class="hbadge">${icon(tp.icon)}</span>${esc(tp.name)}</button>`).join('')}</div></div>` : ''}
    <label class="field"><span>Nombre</span><input class="input" name="name" required maxlength="60" value="${esc(v.name)}" placeholder="Ej. Caminar"></label>
    <div class="field"><span>Icono</span><div class="icon-grid c-${v.color}" role="radiogroup" aria-label="Icono">${HABIT_ICONS.map(ic => `<label title="${ic}"><input type="radio" name="icon" value="${ic}" ${v.icon === ic ? 'checked' : ''} aria-label="${ic}"><span>${icon(ic)}</span></label>`).join('')}</div></div>
    <div class="field"><span>Color de línea</span><div class="color-row" role="radiogroup" aria-label="Color">${LINE_COLORS.map(c => `<label class="c-${c}" title="${COLOR_NAMES[c]}"><input type="radio" name="color" value="${c}" ${v.color === c ? 'checked' : ''} aria-label="${COLOR_NAMES[c]}"><span></span></label>`).join('')}</div></div>
    <div class="field"><span>Tipo</span>
      <div class="seg" role="group"><button type="button" data-kind="check" aria-pressed="${v.kind === 'check'}">Sí / No</button><button type="button" data-kind="count" aria-pressed="${v.kind === 'count'}">Cantidad</button></div>
      <input type="hidden" name="kind" value="${v.kind}">
      <div class="f2" data-show="count" ${v.kind === 'count' ? '' : 'hidden'}><label class="field"><span>Meta diaria</span><input class="input" type="number" min="1" max="999" name="target" value="${v.target || 1}"></label><label class="field"><span>Unidad</span><input class="input" name="unit" value="${esc(v.unit)}" placeholder="vasos, páginas, minutos"></label></div>
    </div>
    <div class="field"><span>Frecuencia</span>
      <div class="seg" role="group"><button type="button" data-freq="daily" aria-pressed="${f.type === 'daily'}">Todos los días</button><button type="button" data-freq="days" aria-pressed="${f.type === 'days'}">Días específicos</button><button type="button" data-freq="weekly" aria-pressed="${f.type === 'weekly'}">Veces por semana</button></div>
      <input type="hidden" name="freq" value="${f.type}">
      <div class="day-row" data-show="days" ${f.type === 'days' ? '' : 'hidden'}>${days.map(d => `<label title="${cap(DAYS[d])}"><input type="checkbox" name="days" value="${d}" ${f.days.includes(d) ? 'checked' : ''} aria-label="${DAYS[d]}"><span>${DAY1[d]}</span></label>`).join('')}</div>
      <label class="field" data-show="weekly" ${f.type === 'weekly' ? '' : 'hidden'}><span>Veces por semana (cualquier día)</span><input class="input" type="number" min="1" max="7" name="times" value="${f.times || 3}" style="max-width:120px"></label>
    </div>
    <label class="field"><span>Momento del día</span><select class="input" name="part">${PARTS.map(p => `<option value="${p.id}" ${v.part === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}</select><small>Agrupa tus hábitos en rutinas de mañana, tarde y noche.</small></label>
    <div class="field"><span>Plan «cuando–entonces»</span>
      <div class="plan"><span>Cuando…</span><input class="input" name="when" value="${esc(v.when)}" placeholder="Después de desayunar" aria-label="Señal: cuándo"><span>entonces…</span><input class="input" name="then" value="${esc(v.then)}" placeholder="salgo a caminar 20 minutos" aria-label="Acción: qué harás"></div>
      <p class="help">Anclar el hábito a algo que ya haces es la técnica con más respaldo: un metaanálisis de 94 estudios encontró un efecto medio-grande sobre el cumplimiento.</p>
    </div>
    <label class="field"><span>Versión mínima</span><input class="input" name="minVersion" value="${esc(v.minVersion)}" placeholder="Caminar 5 minutos"><small>Para días difíciles. Cuenta para la racha.</small></label>
    <label class="field"><span>¿Por qué te importa?</span><textarea class="input" name="why" rows="2" placeholder="Quiero tener energía para jugar con mis hijos">${esc(v.why)}</textarea></label>
    <div class="peek-foot" style="margin:0 -26px -48px;position:sticky;bottom:-48px">
      <button type="button" class="btn" data-a="peek-close">Cancelar</button>
      <button class="btn btn-primary">${isNew ? 'Crear hábito' : 'Guardar cambios'}</button>
    </div>
  </form>`;
}

function bindHabitEditor() {
  const p = $('#peek');
  p.addEventListener('click', e => {
    const form = e.target.closest('[data-form="habit"]');
    if (!form) return;
    const k = e.target.closest('[data-kind]'), fr = e.target.closest('[data-freq]');
    if (k) {
      $('[name="kind"]', form).value = k.dataset.kind;
      $$('[data-kind]', form).forEach(b => b.setAttribute('aria-pressed', b === k));
      $('[data-show="count"]', form).hidden = k.dataset.kind !== 'count';
    }
    if (fr) {
      $('[name="freq"]', form).value = fr.dataset.freq;
      $$('[data-freq]', form).forEach(b => b.setAttribute('aria-pressed', b === fr));
      $('[data-show="days"]', form).hidden = fr.dataset.freq !== 'days';
      $('[data-show="weekly"]', form).hidden = fr.dataset.freq !== 'weekly';
    }
  });
  p.addEventListener('change', e => {
    if (e.target.name === 'color') {
      const grid = $('.icon-grid', p);
      if (grid) grid.className = `icon-grid c-${e.target.value}`;
    }
  });
  p.addEventListener('submit', e => {
    const form = e.target;
    if (form.dataset.form !== 'habit') return;
    e.preventDefault();
    const fd = new FormData(form);
    const type = fd.get('freq');
    let days = fd.getAll('days').map(Number);
    if (type === 'days' && !days.length) { toast('Elige al menos un día de la semana'); return; }
    if (type === 'daily') days = [0, 1, 2, 3, 4, 5, 6];
    const data = {
      name: String(fd.get('name')).trim(),
      icon: fd.get('icon') || 'target',
      color: fd.get('color') || 'green',
      kind: fd.get('kind'),
      target: fd.get('kind') === 'count' ? clamp(Number(fd.get('target')) || 1, 1, 999) : 1,
      unit: String(fd.get('unit') || '').trim(),
      freq: { type, days, times: clamp(Number(fd.get('times')) || 3, 1, 7) },
      part: fd.get('part'),
      when: String(fd.get('when') || '').trim(),
      then: String(fd.get('then') || '').trim(),
      minVersion: String(fd.get('minVersion') || '').trim(),
      why: String(fd.get('why') || '').trim()
    };
    if (!data.name) { toast('Ponle un nombre al hábito'); return; }
    const id = form.dataset.id;
    if (id) {
      const h = habitById(id);
      Object.assign(h, data);
      save();
      ui.peek = { kind: 'habit', id };
      renderPeek();
      toast('Hábito actualizado');
    } else {
      const h = createHabit(data);
      closePeek();
      toast(`«${h.name}» creado. Márcalo hoy para empezar la línea.`);
    }
    render();
  });
}

function habitMenu(anchor, h, d) {
  const e = hEntry(h, d);
  const items = [];
  if (h.kind === 'count') {
    items.push({ html: `<div class="menu-num"><span class="muted">Cantidad</span><input class="input input-sm" type="number" min="0" max="999" value="${(e && e.n) || 0}" data-num aria-label="Cantidad"><span class="muted">/ ${h.target} ${esc(h.unit)}</span></div>` });
  } else {
    items.push({ icon: 'check', label: 'Hecho', fn: () => { hSet(h, d, { s: 'done' }); flashHabit(h, d); } });
  }
  items.push({ icon: 'half', label: 'Versión mínima', hint: h.minVersion || '', fn: () => { hSet(h, d, { s: 'min' }); flashHabit(h, d); } });
  items.push({ icon: 'skip', label: 'Saltar este día', hint: 'No cuenta en contra', fn: () => { hSet(h, d, { s: 'skip' }); render(); } });
  if (e) items.push({ icon: 'undo', label: 'Borrar registro', fn: () => { hSet(h, d, null); render(); } });
  items.push('sep');
  items.push({ icon: 'arrowUpRight', label: 'Ver detalle', fn: () => openHabit(h.id) });
  openMenu(anchor, items, {
    onMount(pop) {
      const n = $('[data-num]', pop);
      if (n) {
        n.focus(); n.select();
        const commit = () => { const v = clamp(Number(n.value) || 0, 0, 999); hSet(h, d, v ? { n: v } : null); closePop(); render(); };
        n.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); commit(); } });
        n.addEventListener('change', commit);
      }
    }
  });
}
function flashHabit(h, d) {
  ui.flash = h.id + d;
  render();
  setTimeout(() => { if (ui.flash === h.id + d) ui.flash = null; }, 600);
}
