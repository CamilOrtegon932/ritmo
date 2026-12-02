/* Ritmo — núcleo: utilidades, iconos, estado y reglas del dominio */
'use strict';

/* ================= Utilidades ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const uid = (p = 'x') => p + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ================= Fechas ================= */
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DAY3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const DAY1 = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const addDaysS = (s, n) => ds(addDays(pd(s), n));
const todayS = () => ds(new Date());
const diffDays = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = m => { m = clamp(Math.round(m), 0, 24 * 60 - 1); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const isWeekend = s => { const g = pd(s).getDay(); return g === 0 || g === 6; };

function weekStartOf(d) { const w = S.settings.weekStart; return addDays(d, -((d.getDay() - w + 7) % 7)); }
const weekStartS = s => ds(weekStartOf(pd(s)));
const weekDays = startS => Array.from({ length: 7 }, (_, i) => addDaysS(startS, i));
const dowOrder = () => Array.from({ length: 7 }, (_, i) => (S.settings.weekStart + i) % 7);

function fmtDay(s) { const d = pd(s); return `${d.getDate()} ${MON3[d.getMonth()]}`; }
function fmtLong(s) { const d = pd(s); return `${DAYS[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`; }
function fmtRel(s) {
  if (!s) return '';
  const n = diffDays(s, todayS());
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n === -1) return 'Ayer';
  if (n > 1 && n < 7) return cap(DAYS[pd(s).getDay()]);
  const d = pd(s);
  return d.getFullYear() === new Date().getFullYear() ? fmtDay(s) : `${fmtDay(s)} ${d.getFullYear()}`;
}
function fmtTime(t) {
  if (!t) return '';
  if (S.settings.clock === '24') return t;
  const m = toMin(t); let h = Math.floor(m / 60); const mm = m % 60;
  const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12;
  return mm ? `${h}:${pad(mm)} ${ap}` : `${h} ${ap}`;
}
function fmtHour(h) {
  if (S.settings.clock === '24') return `${pad(h)}:00`;
  if (h === 0) return '12 am';
  if (h === 12) return '12 pm';
  return h < 12 ? `${h} am` : `${h - 12} pm`;
}
function fmtDur(min) {
  min = Math.max(0, Math.round(min));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
function fmtAgo(ts) {
  if (!ts) return '';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  const d = new Date(ts);
  return `el ${d.getDate()} ${MON3[d.getMonth()]}`;
}

/* ================= Iconos (SVG propios, trazo 1.8) ================= */
const IC = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="11" rx="1.5"/><rect x="16" y="4" width="5" height="7" rx="1.5"/>',
  habits: '<path d="M17 2.5l3 3-3 3"/><path d="M4 11.5v-1a5 5 0 0 1 5-5h11"/><path d="M7 21.5l-3-3 3-3"/><path d="M20 12.5v1a5 5 0 0 1-5 5H4"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5 16 16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  chevL: '<path d="M15 18l-6-6 6-6"/>',
  chevR: '<path d="M9 18l6-6-6-6"/>',
  chevD: '<path d="M6 9l6 6 6-6"/>',
  chevU: '<path d="M18 15l-6-6-6 6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  checklist: '<path d="M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17M11 6h10M11 12h10M11 18h10"/>',
  notes: '<path d="M4 6h16M4 10.5h16M4 15h10M4 19.5h7"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  alert: '<path d="M12 3.5 21.5 20h-19z"/><path d="M12 10v4.5M12 17.4v.1"/>',
  block: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  sunrise: '<path d="M12 2.5v5M5.6 9.6 7 11M18.4 9.6 17 11M3 18.5h18M7 18.5a5 5 0 0 1 10 0M9 5l3-2.5L15 5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  anytime: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.6 3"/><path d="M12 8v4l2.5 1.5"/>',
  flame: '<path d="M12 21.5c3.9 0 6.8-2.7 6.8-6.5 0-3.4-2.3-5.5-3.8-7.8-.6 1.9-1.7 2.9-2.9 2.9.4-2.9-1-5.8-3.4-7.6.3 3.4-3.4 6.1-3.4 10.7 0 4.3 2.8 8.3 6.7 8.3z"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  skip: '<path d="M5 5l9 7-9 7z"/><path d="M19 5v14"/>',
  half: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
  status: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5H12z" fill="currentColor"/>',
  layers: '<path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="M2.5 12.5 12 17.5l9.5-5M2.5 16.5 12 21.5l9.5-5"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  /* iconos de hábitos */
  drop: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/>',
  walk: '<ellipse cx="8" cy="8" rx="2.6" ry="4.2"/><path d="M6.4 14.6h3.2v1.2a1.6 1.6 0 0 1-3.2 0z"/><ellipse cx="16" cy="11.5" rx="2.6" ry="4.2"/><path d="M14.4 18.1h3.2v1.2a1.6 1.6 0 0 1-3.2 0z"/>',
  lotus: '<path d="M12 20c-2.6-1.8-3.8-4.3-3.8-7.1S9.7 7.5 12 5c2.3 2.5 3.8 5.1 3.8 7.9S14.6 18.2 12 20z"/><path d="M12 20c-4.4 0-7.8-2-9-5.2 2.4-.3 4.4.2 6 1.4M12 20c4.4 0 7.8-2 9-5.2-2.4-.3-4.4.2-6 1.4"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13.5 6.5l4 4"/>',
  wallet: '<rect x="3" y="6.5" width="18" height="13.5" rx="2.5"/><path d="M3 10.5h18M16 15h2M6 6.5 15 3.5l1 3"/>',
  apple: '<path d="M12 7.5c-1.6-1-5.1-1.4-6.5 1.6S5.2 16.4 8 19.6c1.5 1.6 2.7 1 4 .5 1.3.5 2.5 1.1 4-.5 2.8-3.2 3.9-7.5 2.5-10.5S13.6 6.5 12 7.5z"/><path d="M12 7.5c0-2 1-3.6 3-4.5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  bed: '<path d="M3 18.5V6M3 13.5h18v5M21 13.5a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.8" r="1.8"/>',
  coffee: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M8.5 3v3M12.5 3v3"/>',
  music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  leaf: '<path d="M5 19.5C5 11 10 5 20 4.5c0 10-6 15-14 15"/><path d="M5 19.5l7.5-7.5"/>',
  phoneOff: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2M3 3l18 18"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.8z"/>',
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2a4.5 4.5 0 0 1 5 5.3"/>'
};
function icon(name, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${IC[name] || IC.target}</svg>`;
}
const BRAND_SVG = '<svg viewBox="0 0 40 16" aria-hidden="true"><path d="M3 8h34" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".45"/><circle cx="6" cy="8" r="4.6" fill="var(--l-orange)"/><circle cx="20" cy="8" r="4.6" fill="var(--l-green)"/><circle cx="34" cy="8" r="3.6" fill="var(--rail)" stroke="var(--l-blue)" stroke-width="2.4"/></svg>';

/* ================= Catálogos ================= */
const STORE_KEY = 'ritmo.v2';
const LINE_COLORS = ['blue', 'orange', 'green', 'red', 'purple', 'yellow', 'teal', 'magenta', 'slate'];
const COLOR_NAMES = { blue: 'Azul', orange: 'Naranja', green: 'Verde', red: 'Rojo', purple: 'Morado', yellow: 'Amarillo', teal: 'Turquesa', magenta: 'Magenta', slate: 'Gris' };
const GROUPS = [{ id: 'todo', name: 'Por hacer' }, { id: 'doing', name: 'En curso' }, { id: 'done', name: 'Completado' }];
const PRIORITIES = [
  { v: 4, name: 'Urgente', color: 'red' },
  { v: 3, name: 'Alta', color: 'orange' },
  { v: 2, name: 'Media', color: 'yellow' },
  { v: 1, name: 'Baja', color: 'blue' },
  { v: 0, name: 'Sin prioridad', color: 'slate' }
];
const prioOf = v => PRIORITIES.find(p => p.v === v) || PRIORITIES[4];
const PARTS = [
  { id: 'morning', name: 'Mañana', icon: 'sunrise' },
  { id: 'afternoon', name: 'Tarde', icon: 'sun' },
  { id: 'evening', name: 'Noche', icon: 'moon' },
  { id: 'anytime', name: 'Cualquier momento', icon: 'anytime' }
];
const HABIT_ICONS = ['drop', 'book', 'walk', 'lotus', 'dumbbell', 'moon', 'sun', 'pen', 'wallet', 'apple', 'heart', 'bed', 'coffee', 'music', 'code', 'leaf', 'phoneOff', 'star', 'checklist', 'calendar', 'home', 'people'];
const HABIT_TEMPLATES = [
  { name: 'Beber agua', icon: 'drop', color: 'blue', kind: 'count', target: 8, unit: 'vasos', part: 'anytime', when: 'Cada vez que me levante del escritorio', then: 'tomo un vaso de agua', minVersion: 'Un vaso al despertar' },
  { name: 'Leer', icon: 'book', color: 'purple', kind: 'count', target: 10, unit: 'páginas', part: 'evening', when: 'Después de lavarme los dientes en la noche', then: 'leo 10 páginas', minVersion: 'Leer una página' },
  { name: 'Caminar', icon: 'walk', color: 'green', part: 'morning', when: 'Después del desayuno', then: 'salgo a caminar 20 minutos', minVersion: 'Caminar 5 minutos' },
  { name: 'Meditar', icon: 'lotus', color: 'teal', part: 'morning', when: 'Después de servir el café', then: 'medito 10 minutos', minVersion: 'Tres respiraciones profundas' },
  { name: 'Planificar el día', icon: 'checklist', color: 'orange', part: 'morning', freq: { type: 'days', days: [1, 2, 3, 4, 5], times: 3 }, when: 'Al abrir el computador', then: 'reviso Hoy y elijo mis 3 prioridades', minVersion: 'Elegir la tarea más importante' },
  { name: 'Ejercicio', icon: 'dumbbell', color: 'red', part: 'afternoon', freq: { type: 'weekly', days: [], times: 3 }, when: 'Al terminar la jornada', then: 'entreno 30 minutos', minVersion: '10 sentadillas' },
  { name: 'Desconectar pantallas', icon: 'phoneOff', color: 'magenta', part: 'evening', when: 'A las 10 pm', then: 'dejo el celular fuera del cuarto', minVersion: 'Modo avión 15 minutos antes de dormir' },
  { name: 'Revisión semanal', icon: 'calendar', color: 'slate', part: 'morning', freq: { type: 'days', days: [1], times: 1 }, when: 'El lunes después del café', then: 'reviso el tablero y planeo la semana', minVersion: 'Mirar el tablero 5 minutos' }
];

/* ================= Estado ================= */
function defaultState() {
  return {
    version: 2,
    tasks: [],
    statuses: [
      { id: 's_todo', name: 'Pendiente', group: 'todo', color: 'slate', wip: 0 },
      { id: 's_doing', name: 'En progreso', group: 'doing', color: 'blue', wip: 3 },
      { id: 's_wait', name: 'En espera', group: 'doing', color: 'orange', wip: 0 },
      { id: 's_done', name: 'Hecho', group: 'done', color: 'green', wip: 0 }
    ],
    labels: [
      { id: 'l_work', name: 'Trabajo', color: 'blue' },
      { id: 'l_personal', name: 'Personal', color: 'purple' },
      { id: 'l_health', name: 'Salud', color: 'green' },
      { id: 'l_study', name: 'Estudio', color: 'orange' },
      { id: 'l_home', name: 'Hogar', color: 'teal' }
    ],
    habits: [],
    hlogs: {},
    settings: { styleV2: true, theme: 'dark', clock: '12', weekStart: 1, showWeekends: true, dayStart: 7, calMode: 'week', density: 'detailed', collapsed: {}, freshSeen: '' }
  };
}
function taskDefaults() {
  return { id: uid('t'), title: '', date: '', start: '', end: '', status: 's_todo', priority: 0, labels: [], notes: '', links: [], checklist: [], blocked: false, blockedReason: '', createdAt: Date.now(), updatedAt: Date.now(), completedAt: null, order: Date.now() };
}
function habitDefaults() {
  return { id: uid('h'), name: '', icon: 'target', color: 'green', kind: 'check', target: 1, unit: '', freq: { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6], times: 3 }, part: 'anytime', when: '', then: '', minVersion: '', why: '', start: todayS(), archived: false, order: Date.now(), createdAt: Date.now() };
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const d = defaultState();
      const st = { ...d, ...s, settings: { ...d.settings, ...(s.settings || {}) } };
      // Estilo v2 (hero oscuro): se aplica una vez a quienes ya tenían datos guardados
      if (!st.settings.styleV2) { st.settings.theme = 'dark'; st.settings.styleV2 = true; }
      return st;
    }
  } catch (e) { /* datos corruptos: empezamos limpio */ }
  const s = defaultState();
  migrateV1(s);
  return s;
}
/* Trae datos del prototipo anterior (ritmo.v1) si existen en este navegador */
function migrateV1(s) {
  try {
    const old = JSON.parse(localStorage.getItem('ritmo.v1'));
    if (!old || !old.habits) return;
    (old.events || []).forEach(e => s.tasks.push({ ...taskDefaults(), title: e.title || 'Sin título', date: e.date || '', start: e.start || '', end: e.end || '', notes: e.note || '' }));
    (old.habits || []).forEach((h, i) => {
      const days = Array.isArray(h.days) ? h.days : [0, 1, 2, 3, 4, 5, 6];
      s.habits.push({ ...habitDefaults(), id: h.id || uid('h'), name: h.name || 'Hábito', color: LINE_COLORS[i % 8], freq: days.length === 7 ? { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6], times: 3 } : { type: 'days', days, times: 3 }, when: h.cue || '', minVersion: h.min || '', start: h.start || todayS(), archived: !!h.archived, order: i });
    });
    Object.entries(old.logs || {}).forEach(([d, l]) => {
      s.hlogs[d] = {};
      Object.entries(l).forEach(([hid, v]) => { if (['done', 'min', 'skip'].includes(v)) s.hlogs[d][hid] = { s: v }; });
    });
  } catch (e) { /* sin datos previos */ }
}
let saveTimer = null;
function save() {
  S.meta = S.meta || {};
  S.meta.updatedAt = Date.now();
  if (typeof RitmoSync !== 'undefined') RitmoSync.push();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
    catch (e) { toast('No se pudo guardar: el almacenamiento del navegador está lleno o bloqueado.'); }
  }, 120);
}
function saveNow() { clearTimeout(saveTimer); try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* noop */ } }
window.addEventListener('beforeunload', saveNow);

/* ================= Tareas ================= */
const statusById = id => S.statuses.find(s => s.id === id) || S.statuses[0];
const groupOf = t => statusById(t.status).group;
const isDone = t => groupOf(t) === 'done';
const firstStatus = g => S.statuses.find(s => s.group === g) || S.statuses[0];
const labelById = id => S.labels.find(l => l.id === id);
const taskById = id => S.tasks.find(t => t.id === id);
function taskColor(t) {
  const l = (t.labels || []).map(labelById).find(Boolean);
  return l ? l.color : statusById(t.status).color || 'slate';
}
const byStart = (a, b) => (a.start || '').localeCompare(b.start || '') || a.order - b.order;
const byOrder = (a, b) => a.order - b.order;
const byDateStart = (a, b) => (a.date || '9999').localeCompare(b.date || '9999') || byStart(a, b);
function isOverdue(t) { return !isRepeat(t) && !!t.date && t.date < todayS() && !isDone(t); }

/* ================= Tareas que se repiten =================
   Una tarea con repeat = { freq, days, until } es una serie: su fecha es el inicio.
   Cada día que le toca se genera una "ocurrencia" virtual; lo hecho se guarda por día en doneDates,
   y los días quitados en skipDates. */
const REPEATS = [
  { v: '', n: 'No se repite' },
  { v: 'daily', n: 'Todos los días' },
  { v: 'weekdays', n: 'Entre semana (lun–vie)' },
  { v: 'weekly', n: 'Cada semana' },
  { v: 'monthly', n: 'Cada mes' }
];
const isRepeat = t => !!(t && t.repeat && t.repeat.freq);
function occursOn(t, d) {
  const r = t.repeat;
  if (!isRepeat(t) || !t.date || d < t.date) return false;
  if (r.until && d > r.until) return false;
  if (t.skipDates && t.skipDates[d]) return false;
  const dd = pd(d), dow = dd.getDay();
  if (r.freq === 'daily') return true;
  if (r.freq === 'weekdays') return dow >= 1 && dow <= 5;
  if (r.freq === 'weekly') return (r.days && r.days.length ? r.days : [pd(t.date).getDay()]).includes(dow);
  if (r.freq === 'monthly') return dd.getDate() === pd(t.date).getDate();
  return false;
}
function occurrence(t, d) {
  const done = !!(t.doneDates && t.doneDates[d]);
  const base = statusById(t.status).group === 'done' ? firstStatus('todo').id : t.status;
  return { ...t, date: d, status: done ? firstStatus('done').id : base, _occ: d };
}
/* Todas las tareas de un día: las normales con esa fecha y las ocurrencias de las series */
function tasksOn(d) {
  const out = [];
  S.tasks.forEach(t => {
    if (isRepeat(t)) { if (occursOn(t, d)) out.push(occurrence(t, d)); }
    else if (t.date === d) out.push(t);
  });
  return out;
}
function toggleOcc(t, d) {
  t.doneDates = t.doneDates || {};
  if (t.doneDates[d]) delete t.doneDates[d]; else t.doneDates[d] = Date.now();
  updateTask(t, {});
  return !!t.doneDates[d];
}
function repeatText(t) {
  if (!isRepeat(t)) return '';
  const r = t.repeat;
  let s = { daily: 'Todos los días', weekdays: 'Entre semana', monthly: `Cada mes, el día ${pd(t.date).getDate()}` }[r.freq] || '';
  if (r.freq === 'weekly') {
    const days = r.days && r.days.length ? r.days : [pd(t.date).getDay()];
    s = 'Cada ' + dowOrder().filter(g => days.includes(g)).map(g => DAYS[g]).join(', ');
  }
  return r.until ? `${s} · hasta el ${fmtDay(r.until)}` : s;
}
function endOf(t) { return t.end && toMin(t.end) > toMin(t.start) ? t.end : fromMin(toMin(t.start) + 60); }

function createTask(data) {
  const t = { ...taskDefaults(), ...data };
  if (!S.statuses.some(s => s.id === t.status)) t.status = firstStatus('todo').id;
  if (t.start && !t.end) t.end = fromMin(toMin(t.start) + 60);
  if (!t.start) t.end = '';
  if (isRepeat(t) && !t.date) t.date = todayS();
  if (!isRepeat(t)) t.repeat = null;
  const col = S.tasks.filter(x => x.status === t.status);
  t.order = col.length ? Math.max(...col.map(x => x.order)) + 1 : 1;
  if (isDone(t)) t.completedAt = Date.now();
  S.tasks.push(t);
  save();
  return t;
}
function updateTask(t, patch) {
  const wasDone = isDone(t);
  Object.assign(t, patch, { updatedAt: Date.now() });
  if (t.start && (!t.end || toMin(t.end) <= toMin(t.start))) t.end = fromMin(toMin(t.start) + 60);
  if (!t.start) t.end = '';
  const nowDone = isDone(t);
  if (!wasDone && nowDone) t.completedAt = Date.now();
  if (wasDone && !nowDone) t.completedAt = null;
  save();
}
function toggleDone(t) {
  if (isDone(t)) {
    const back = t.prevStatus && S.statuses.find(s => s.id === t.prevStatus && s.group !== 'done');
    updateTask(t, { status: back ? back.id : firstStatus('todo').id });
  } else {
    updateTask(t, { prevStatus: t.status, status: firstStatus('done').id });
  }
}
function deleteTask(t) {
  const idx = S.tasks.indexOf(t);
  if (idx < 0) return;
  S.tasks.splice(idx, 1);
  save();
  toast('Tarea eliminada', { label: 'Deshacer', fn: () => { S.tasks.splice(Math.min(idx, S.tasks.length), 0, t); save(); render(); } });
}
function duplicateTask(t) {
  const copy = JSON.parse(JSON.stringify(t));
  return createTask({ ...copy, id: uid('t'), title: t.title + ' (copia)', createdAt: Date.now(), updatedAt: Date.now(), completedAt: null, status: isDone(t) ? firstStatus('todo').id : t.status });
}
function safeUrl(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; }
}
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };

/* ================= Captura rápida (lenguaje natural) ================= */
const MONTH_IDX = { ene: 0, enero: 0, feb: 1, febrero: 1, mar: 2, marzo: 2, abr: 3, abril: 3, may: 4, mayo: 4, jun: 5, junio: 5, jul: 6, julio: 6, ago: 7, agosto: 7, sep: 8, sept: 8, septiembre: 8, set: 8, setiembre: 8, oct: 9, octubre: 9, nov: 10, noviembre: 10, dic: 11, diciembre: 11 };
const WD_IDX = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
function parseQuick(text) {
  let s = ' ' + String(text || '') + ' ';
  const out = { title: '', date: '', start: '', end: '', labels: [], priority: null, repeat: null };
  const take = (re, fn) => { s = s.replace(re, (...m) => (fn(...m) === false ? m[0] : ' ')); };
  const t0 = pd(todayS());

  take(/\s!(urgente|alta|media|baja|[1-4])(?=\s)/i, (m, p) => { out.priority = { urgente: 4, alta: 3, media: 2, baja: 1, 1: 4, 2: 3, 3: 2, 4: 1 }[norm(p)]; });
  take(/\s#([^\s#]+)(?=\s)/g, (m, name) => {
    const l = S.labels.find(x => norm(x.name) === norm(name)) || S.labels.find(x => norm(x.name).startsWith(norm(name)));
    if (!l) return false;
    if (!out.labels.includes(l.id)) out.labels.push(l.id);
  });
  // Repeticiones (antes que los días sueltos, para no confundir «de lunes a viernes»)
  take(/\s(todos\s+los\s+d(?:í|i)as|a\s+diario|diario|cada\s+d(?:í|i)a)(?=\s)/i, () => { out.repeat = { freq: 'daily', days: [], until: '' }; });
  take(/\s(entre\s+semana|de\s+lunes\s+a\s+viernes|d(?:í|i)as\s+h(?:á|a)biles|lunes\s+a\s+viernes)(?=\s)/i, () => { out.repeat = { freq: 'weekdays', days: [], until: '' }; });
  take(/\s(?:todos\s+los|cada)\s+((?:(?:lunes|martes|mi(?:é|e)rcoles|jueves|viernes|s(?:á|a)bados?|domingos?)(?:\s*,\s*|\s+y\s+)?)+)(?=\s)/i, (m, list) => {
    const days = (list.match(/lunes|martes|mi(?:é|e)rcoles|jueves|viernes|s(?:á|a)bado|domingo/gi) || []).map(w => WD_IDX[norm(w)]);
    if (!days.length) return false;
    out.repeat = { freq: 'weekly', days: [...new Set(days)], until: '' };
    let n = Math.min(...days.map(g => (g - t0.getDay() + 7) % 7));
    out.date = ds(addDays(t0, n));
  });
  take(/\s(cada\s+semana|semanal(?:mente)?)(?=\s)/i, () => { out.repeat = { freq: 'weekly', days: [], until: '' }; });
  take(/\s(cada\s+mes|mensual(?:mente)?)(?=\s)/i, () => { out.repeat = { freq: 'monthly', days: [], until: '' }; });
  take(/\spasado\s+ma(ñ|n)ana(?=\s)/i, () => { out.date = ds(addDays(t0, 2)); });
  take(/\shoy(?=\s)/i, () => { out.date = ds(t0); });
  take(/(?<!\bla)\sma(ñ|n)ana(?=\s)/i, () => { out.date = ds(addDays(t0, 1)); });
  take(/\s(?:el\s+|este\s+|pr(?:ó|o)ximo\s+)?(lunes|martes|mi(?:é|e)rcoles|jueves|viernes|s(?:á|a)bado|domingo)(?=\s)/i, (m, w) => {
    const target = WD_IDX[norm(w)];
    let n = (target - t0.getDay() + 7) % 7; if (n === 0) n = 7;
    out.date = ds(addDays(t0, n));
  });
  take(/\s(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/, (m, d, mo, y) => {
    let yy = y ? Number(y.length === 2 ? '20' + y : y) : t0.getFullYear();
    let dt = new Date(yy, Number(mo) - 1, Number(d));
    if (dt.getMonth() !== Number(mo) - 1) return false;
    if (!y && dt < t0) dt = new Date(yy + 1, Number(mo) - 1, Number(d));
    out.date = ds(dt);
  });
  take(/\s(?:el\s+)?(\d{1,2})\s+(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|may|jun|jul|ago|sept|sep|set|oct|nov|dic)\.?(?=\s)/i, (m, d, mo) => {
    const mi = MONTH_IDX[norm(mo)];
    let dt = new Date(t0.getFullYear(), mi, Number(d));
    if (dt.getMonth() !== mi) return false;
    if (dt < t0) dt = new Date(t0.getFullYear() + 1, mi, Number(d));
    out.date = ds(dt);
  });
  const T = '(\\d{1,2})(?::(\\d{2}))?\\s*(a\\.?\\s?m\\.?|p\\.?\\s?m\\.?)?';
  const toHM = (h, mm, ap, loose) => {
    h = Number(h); mm = Number(mm || 0);
    const a = ap ? norm(ap).replace(/[\s.]/g, '') : '';
    if (a.startsWith('p') && h < 12) h += 12;
    if (a.startsWith('a') && h === 12) h = 0;
    if (!a && loose && h >= 1 && h <= 7) h += 12;
    if (h > 23 || mm > 59) return null;
    return `${pad(h)}:${pad(mm)}`;
  };
  take(new RegExp('\\s(?:de\\s+|a\\s+las?\\s+)?' + T + '\\s*(?:-|–|a|hasta)\\s*' + T + '(?=\\s)', 'gi'), (m, h1, m1, a1, h2, m2, a2) => {
    if (out.start || !(m1 || a1 || m2 || a2)) return false;
    const st = toHM(h1, m1, a1 || (a2 && Number(h1) <= Number(h2) ? a2 : ''), !a1 && !a2);
    const en = toHM(h2, m2, a2, !a2);
    if (!st || !en) return false;
    out.start = st; out.end = toMin(en) > toMin(st) ? en : '';
  });
  if (!out.start) {
    take(new RegExp('\\s(a\\s+las?\\s+)?' + T + '(?=\\s)', 'gi'), (m, pre, h, mm, ap) => {
      if (out.start || (!mm && !ap && !pre)) return false;
      const st = toHM(h, mm, ap, !ap);
      if (!st) return false;
      out.start = st;
    });
  }
  out.title = cap(s.replace(/\s+/g, ' ').trim());
  if (out.repeat && !out.date) out.date = ds(t0);
  if (out.repeat && out.repeat.freq === 'weekly' && !out.repeat.days.length) out.repeat.days = [pd(out.date).getDay()];
  return out;
}
function quickChips(p) {
  const out = [];
  if (p.date) out.push(`<span class="chip c-blue">${icon('calendar')}${esc(fmtRel(p.date))}</span>`);
  if (p.start) out.push(`<span class="chip c-teal">${icon('clock')}${esc(fmtTime(p.start))}${p.end ? '–' + esc(fmtTime(p.end)) : ''}</span>`);
  p.labels.forEach(id => { const l = labelById(id); if (l) out.push(`<span class="chip c-${l.color}"><span class="dot"></span>${esc(l.name)}</span>`); });
  if (p.repeat) out.push(`<span class="chip c-purple">${icon('habits')}${esc(repeatText({ repeat: p.repeat, date: p.date || todayS() }))}</span>`);
  if (p.priority != null) { const pr = prioOf(p.priority); out.push(`<span class="chip c-${pr.color}">${icon('flag')}${pr.name}</span>`); }
  return out.join('');
}

/* ================= Hábitos ================= */
const DECAY = Math.pow(0.5, 1 / 13); // vida media de 13 repeticiones
const habitById = id => S.habits.find(h => h.id === id);
const activeHabits = () => S.habits.filter(h => !h.archived).sort((a, b) => a.order - b.order);
function hEntry(h, d) { return (S.hlogs[d] || {})[h.id]; }
function hScheduled(h, d) {
  if (h.archived || d < h.start) return false;
  if (h.freq.type === 'days') return h.freq.days.includes(pd(d).getDay());
  return true;
}
/* valor 0..1, o null si el día se saltó */
function hVal(h, e) {
  if (!e) return 0;
  if (e.s === 'skip') return null;
  if (e.s === 'min') return 1;
  if (h.kind === 'count') return Math.min(1, (e.n || 0) / (h.target || 1));
  return e.s === 'done' ? 1 : 0;
}
function hState(h, d) {
  const t = todayS();
  if (d < h.start) return 'off';
  const e = hEntry(h, d);
  if (h.freq.type !== 'weekly' && !hScheduled(h, d)) return 'off';
  if (e) {
    if (e.s === 'skip') return 'skip';
    if (e.s === 'min') return 'min';
    const v = hVal(h, e);
    if (v === 1) return 'done';
    if (v > 0) return d < t && h.freq.type !== 'weekly' ? 'miss' : 'partial';
  }
  if (d > t) return 'future';
  if (h.freq.type === 'weekly') return 'opt';
  return d === t ? 'todo' : 'miss';
}
const okState = s => s === 'done' || s === 'min' || s === 'skip';
function hSet(h, d, entry) {
  const day = S.hlogs[d] || (S.hlogs[d] = {});
  if (entry) day[h.id] = entry; else delete day[h.id];
  if (!Object.keys(day).length) delete S.hlogs[d];
  save();
}
/* Clic principal: completa o deshace; en hábitos de cantidad suma uno */
function hToggle(h, d) {
  const e = hEntry(h, d);
  if (h.kind === 'count') {
    if (e && (e.s === 'min' || e.s === 'skip' || hVal(h, e) === 1)) { hSet(h, d, null); return false; }
    const n = ((e && e.n) || 0) + 1;
    hSet(h, d, { n });
    return n >= h.target;
  }
  if (e && (e.s === 'done' || e.s === 'min' || e.s === 'skip')) { hSet(h, d, null); return false; }
  hSet(h, d, { s: 'done' });
  return true;
}
function weekInfo(h, wsS) {
  const t = todayS();
  let cnt = 0, skips = 0, avail = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDaysS(wsS, i);
    if (d < h.start) continue;
    avail++;
    if (d > t) continue;
    const e = hEntry(h, d);
    if (e && e.s === 'skip') skips++;
    else if (hVal(h, e) === 1) cnt++;
  }
  const target = Math.max(0, Math.min(h.freq.times, avail) - skips);
  return { cnt, target, met: target > 0 ? cnt >= target : true, empty: target === 0 };
}
/* Fuerza (promedio exponencial), racha "nunca falles dos veces", cumplimiento y totales */
function hStats(h) {
  const t = todayS();
  let score = 0, cur = 0, best = 0, missRun = 0, total = 0;
  if (h.freq.type !== 'weekly') {
    for (let d = h.start; d <= t; d = addDaysS(d, 1)) {
      if (!hScheduled(h, d)) continue;
      const e = hEntry(h, d), v = hVal(h, e);
      if (d === t && v !== 1 && !(e && e.s === 'skip')) break; // hoy sigue abierto
      if (v === null) continue;
      score = score * DECAY + v * (1 - DECAY);
      if (v === 1) { cur++; total++; missRun = 0; best = Math.max(best, cur); }
      else { missRun++; if (missRun >= 2) cur = 0; }
    }
  } else {
    const curWs = weekStartS(t);
    for (let ws = weekStartS(h.start); ws <= curWs; ws = addDaysS(ws, 7)) {
      const w = weekInfo(h, ws);
      if (w.empty) continue;
      const isCur = ws === curWs;
      if (isCur && !w.met) { for (let k = 0; k < w.cnt; k++) score = score * DECAY + (1 - DECAY); total += w.cnt; break; }
      for (let k = 0; k < w.target; k++) score = score * DECAY + (k < w.cnt ? 1 : 0) * (1 - DECAY);
      total += w.cnt;
      if (w.met) { cur++; missRun = 0; best = Math.max(best, cur); }
      else { missRun++; if (missRun >= 2) cur = 0; }
    }
  }
  // cumplimiento últimos 30 días
  let ok = 0, tot = 0;
  if (h.freq.type !== 'weekly') {
    for (let i = 0; i < 30; i++) {
      const d = addDaysS(t, -i);
      if (!hScheduled(h, d)) continue;
      const e = hEntry(h, d), v = hVal(h, e);
      if (v === null) continue;
      if (d === t && v !== 1) continue;
      tot++; if (v === 1) ok++;
    }
  } else {
    for (let w = 1; w <= 4; w++) {
      const ws = addDaysS(weekStartS(t), -7 * w);
      if (addDaysS(ws, 6) < h.start) continue;
      const info = weekInfo(h, ws);
      tot += info.target; ok += Math.min(info.cnt, info.target);
    }
  }
  const wk = h.freq.type === 'weekly' ? weekInfo(h, weekStartS(t)) : null;
  return { strength: Math.round(score * 100), cur, best, total, rate: tot ? Math.round(ok / tot * 100) : null, atRisk: missRun === 1, week: wk, unit: h.freq.type === 'weekly' ? 'sem' : 'd' };
}
/* ¿Aparece este hábito en el día d? */
function habitDueOn(h, d) {
  if (h.archived || d < h.start) return false;
  if (h.freq.type === 'weekly') {
    const e = hEntry(h, d);
    if (e) return true;
    const w = weekInfo(h, weekStartS(d));
    return !w.met;
  }
  return hScheduled(h, d);
}
function dayHabitProgress(d) {
  const hs = activeHabits().filter(h => habitDueOn(h, d) && hState(h, d) !== 'skip');
  const done = hs.filter(h => ['done', 'min'].includes(hState(h, d))).length;
  return { done, total: hs.length };
}
function freqText(h) {
  const f = h.freq;
  if (f.type === 'daily') return 'Todos los días';
  if (f.type === 'weekly') return `${f.times} ${f.times === 1 ? 'vez' : 'veces'} por semana`;
  const order = dowOrder().filter(d => f.days.includes(d));
  if (order.length === 5 && !f.days.includes(0) && !f.days.includes(6)) return 'Entre semana';
  if (order.length === 2 && f.days.includes(0) && f.days.includes(6)) return 'Fines de semana';
  return order.map(d => DAY3[d]).join(' · ');
}
function createHabit(data) {
  const h = { ...habitDefaults(), ...data };
  h.order = S.habits.length ? Math.max(...S.habits.map(x => x.order)) + 1 : 1;
  S.habits.push(h);
  save();
  return h;
}

/* El estado vive al final: todo lo anterior ya está definido */
let S = loadState();
