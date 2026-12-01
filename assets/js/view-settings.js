/* Ritmo — Ajustes: apariencia, estados, etiquetas y atajos */
'use strict';

function viewSettings() {
  const s = S.settings;
  const seg = (key, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-a="set" data-k="${key}" data-v="${v}" aria-pressed="${String(s[key]) === String(v)}">${l}</button>`).join('')}</div>`;
  const colorSel = (attr, id, cur) => `<select class="input" ${attr}="color" data-id="${id}" aria-label="Color">${LINE_COLORS.map(c => `<option value="${c}" ${c === cur ? 'selected' : ''}>${COLOR_NAMES[c]}</option>`).join('')}</select>`;
  const statuses = S.statuses.map((st, i) => {
    const n = S.tasks.filter(t => t.status === st.id).length;
    return `<div class="srow c-${st.color}">
      <span class="station is-done sm" aria-hidden="true"></span>
      <input class="input" data-st="name" data-id="${st.id}" value="${esc(st.name)}" aria-label="Nombre del estado">
      <div class="srow-tools">
        <button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="st-move" data-id="${st.id}" data-v="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${icon('chevU')}</button>
        <button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="st-move" data-id="${st.id}" data-v="1" ${i === S.statuses.length - 1 ? 'disabled' : ''} aria-label="Bajar">${icon('chevD')}</button>
        <button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="st-del" data-id="${st.id}" aria-label="Eliminar estado ${esc(st.name)}" title="${n ? `${plural(n, 'tarjeta', 'tarjetas')}` : 'Eliminar'}">${icon('trash')}</button>
      </div>
      <div class="srow-opts">
        <select class="input" data-st="group" data-id="${st.id}" aria-label="Grupo de ${esc(st.name)}">${GROUPS.map(g => `<option value="${g.id}" ${g.id === st.group ? 'selected' : ''}>${g.name}</option>`).join('')}</select>
        ${colorSel('data-st', st.id, st.color)}
        <label class="wipin" title="Límite de tarjetas en la columna (0 = sin límite)">Límite WIP<input class="input" type="number" min="0" max="99" data-st="wip" data-id="${st.id}" value="${st.wip || 0}" aria-label="Límite WIP de ${esc(st.name)}"></label>
        <span class="muted" style="font-size:var(--t-xs)">${plural(n, 'tarjeta', 'tarjetas')}</span>
      </div>
    </div>`;
  }).join('');
  const labels = S.labels.map(l => {
    const n = S.tasks.filter(t => (t.labels || []).includes(l.id)).length;
    return `<div class="lrow c-${l.color}">
      <span class="station is-done sm" aria-hidden="true"></span>
      <input class="input" data-lb="name" data-id="${l.id}" value="${esc(l.name)}" aria-label="Nombre de la etiqueta">
      ${colorSel('data-lb', l.id, l.color)}
      <button type="button" class="btn btn-ghost btn-sm btn-icon" data-a="lb-del" data-id="${l.id}" aria-label="Eliminar etiqueta ${esc(l.name)}" title="${n ? `Usada en ${plural(n, 'tarea', 'tareas')}` : 'Eliminar'}">${icon('trash')}</button>
    </div>`;
  }).join('');
  return `<header class="vhead"><div><h1>Ajustes</h1><p>Tus datos se guardan en este navegador y, si inicias sesión, también en la nube.</p></div></header>
  <div class="settings">
    <div>
      <section class="panel" aria-labelledby="apH">
        <div class="panel-h"><h2 id="apH">Apariencia y calendario</h2></div>
        <div class="setting"><div><b>Tema</b><small>«Sistema» sigue la configuración de tu equipo.</small></div>${seg('theme', [['system', 'Sistema'], ['light', 'Claro'], ['dark', 'Oscuro']])}</div>
        <div class="setting"><div><b>Formato de hora</b><small>${fmtTime('15:30')}</small></div>${seg('clock', [['12', '12 h'], ['24', '24 h']])}</div>
        <div class="setting"><div><b>La semana empieza el</b></div>${seg('weekStart', [['1', 'Lunes'], ['0', 'Domingo']])}</div>
        <div class="setting"><div><b>Mostrar fines de semana</b><small>En las vistas de semana y mes.</small></div><label class="switch"><input type="checkbox" data-a="set-toggle" data-k="showWeekends" ${s.showWeekends ? 'checked' : ''} aria-label="Mostrar fines de semana"><span></span></label></div>
        <div class="setting"><div><b>El calendario abre a las</b><small>Hora visible al entrar a día o semana.</small></div><select class="input" style="width:auto" data-set="dayStart" aria-label="Hora de inicio">${Array.from({ length: 13 }, (_, i) => i + 4).map(h => `<option value="${h}" ${s.dayStart === h ? 'selected' : ''}>${fmtHour(h)}</option>`).join('')}</select></div>
      </section>
      <section class="panel" aria-labelledby="syH" style="margin-top:20px">
        <div class="panel-h"><h2 id="syH">Cuenta y sincronización</h2></div>
        <div class="panel-b sync-panel" data-sync-slot></div>
      </section>
      <section class="panel" aria-labelledby="kbH" style="margin-top:20px">
        <div class="panel-h"><h2 id="kbH">Atajos de teclado</h2></div>
        ${shortcutsTable()}
      </section>
    </div>
    <div>
      <section class="panel" aria-labelledby="stH">
        <div class="panel-h"><h2 id="stH">Estados del tablero</h2><button type="button" class="btn btn-sm" data-a="st-add">${icon('plus')}Estado</button></div>
        <p class="help" style="margin:14px 18px 6px">Cada estado pertenece a un grupo: <b>Por hacer</b>, <b>En curso</b> o <b>Completado</b>. Las tareas en un estado «Completado» cuentan como hechas. El límite WIP avisa cuando una columna tiene demasiadas tarjetas.</p>
        ${statuses}
      </section>
      <section class="panel" aria-labelledby="lbH" style="margin-top:20px">
        <div class="panel-h"><h2 id="lbH">Etiquetas</h2><button type="button" class="btn btn-sm" data-a="lb-add">${icon('plus')}Etiqueta</button></div>
        ${labels || '<div class="empty"><p>Sin etiquetas. Crea una para agrupar tus tareas por área.</p></div>'}
      </section>
    </div>
  </div>`;
}

function bindSettingsInputs(root) {
  root.addEventListener('change', e => {
    if (ui.view !== 'ajustes') return;
    const el = e.target;
    if (el.dataset.st) {
      const st = S.statuses.find(x => x.id === el.dataset.id);
      if (!st) return;
      const k = el.dataset.st;
      if (k === 'name') st.name = el.value.trim() || st.name;
      if (k === 'wip') st.wip = clamp(Number(el.value) || 0, 0, 99);
      if (k === 'color') st.color = el.value;
      if (k === 'group') {
        if (st.group !== el.value && S.statuses.filter(x => x.group === st.group).length === 1 && st.group !== 'doing') {
          toast(`Debe quedar al menos un estado en «${GROUPS.find(g => g.id === st.group).name}»`);
          renderMain(); return;
        }
        st.group = el.value;
        S.tasks.filter(t => t.status === st.id).forEach(t => { if (el.value === 'done' && !t.completedAt) t.completedAt = Date.now(); if (el.value !== 'done') t.completedAt = null; });
      }
      save(); render();
    }
    if (el.dataset.lb) {
      const l = labelById(el.dataset.id);
      if (!l) return;
      if (el.dataset.lb === 'name') l.name = el.value.trim() || l.name;
      if (el.dataset.lb === 'color') l.color = el.value;
      save(); render();
    }
    if (el.dataset.set === 'dayStart') { S.settings.dayStart = Number(el.value); ui.tgScroll = null; save(); }
  });
}

function settingsAction(a, el) {
  const id = el.dataset.id;
  if (a === 'set') {
    const k = el.dataset.k; let v = el.dataset.v;
    if (k === 'weekStart') v = Number(v);
    S.settings[k] = v;
    if (k === 'theme') document.documentElement.dataset.theme = v;
    save(); render(); return true;
  }
  if (a === 'set-toggle') { S.settings[el.dataset.k] = el.checked; save(); render(); return true; }
  if (a === 'st-add') {
    const used = S.statuses.map(s => s.color);
    S.statuses.splice(S.statuses.length - 1, 0, { id: uid('s'), name: 'Nuevo estado', group: 'doing', color: LINE_COLORS.find(c => !used.includes(c)) || 'slate', wip: 0 });
    save(); render();
    const inputs = $$('[data-st="name"]'); const inp = inputs[inputs.length - 2]; if (inp) { inp.focus(); inp.select(); }
    return true;
  }
  if (a === 'st-move') {
    const i = S.statuses.findIndex(s => s.id === id), j = i + Number(el.dataset.v);
    if (j < 0 || j >= S.statuses.length) return true;
    [S.statuses[i], S.statuses[j]] = [S.statuses[j], S.statuses[i]];
    save(); render(); return true;
  }
  if (a === 'st-del') {
    const st = S.statuses.find(s => s.id === id);
    const same = S.statuses.filter(s => s.group === st.group && s.id !== id);
    if (!same.length && st.group !== 'doing') { toast(`Debe quedar al menos un estado en «${GROUPS.find(g => g.id === st.group).name}»`); return true; }
    const target = same[0] || firstStatus('todo');
    const n = S.tasks.filter(t => t.status === id).length;
    if (n && !confirm(`«${st.name}» tiene ${plural(n, 'tarjeta', 'tarjetas')}. Se moverán a «${target.name}». ¿Eliminar el estado?`)) return true;
    S.tasks.filter(t => t.status === id).forEach(t => { t.status = target.id; });
    S.statuses = S.statuses.filter(s => s.id !== id);
    save(); render(); toast(`Estado «${st.name}» eliminado`); return true;
  }
  if (a === 'lb-add') {
    const used = S.labels.map(l => l.color);
    S.labels.push({ id: uid('l'), name: 'Nueva etiqueta', color: LINE_COLORS.find(c => !used.includes(c)) || 'slate' });
    save(); render();
    const inputs = $$('[data-lb="name"]'); const inp = inputs[inputs.length - 1]; if (inp) { inp.focus(); inp.select(); }
    return true;
  }
  if (a === 'lb-del') {
    const l = labelById(id);
    const n = S.tasks.filter(t => (t.labels || []).includes(id)).length;
    if (n && !confirm(`«${l.name}» está en ${plural(n, 'tarea', 'tareas')}. Se quitará de ellas. ¿Eliminar la etiqueta?`)) return true;
    S.tasks.forEach(t => { t.labels = (t.labels || []).filter(x => x !== id); });
    S.labels = S.labels.filter(x => x.id !== id);
    save(); render(); return true;
  }
  return false;
}
