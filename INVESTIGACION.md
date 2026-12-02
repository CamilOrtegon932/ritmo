# Ritmo — Investigación y propuesta de producto

> Planificador personal para el día a día: **Hoy**, **Calendario**, **Tablero** (estados tipo Trello/Taiga) y **Hábitos**.
> Fecha de la investigación: 30 de noviembre de 2026.

---

## 1. Resumen ejecutivo

Analicé tres familias de herramientas que ya funcionan bien y la investigación científica sobre formación de hábitos:

| Familia | Referentes | Qué tomamos |
|---|---|---|
| Calendario | Notion Calendar, vista Calendario de bases de datos de Notion | Doble clic / arrastrar para crear, panel lateral de detalle, atajos de teclado (T, J/K, flechas), mostrar/ocultar fines de semana, tareas "todo el día" arriba de la grilla, arrastrar para reprogramar. |
| Estados / tablero | Trello, Taiga, propiedad *Status* de Notion | Columnas = estados, tarjetas con etiquetas de color, fechas con semáforo, checklist con progreso, enlaces, bandera de **bloqueado**, **límites WIP** con aviso visual, filtros y **niveles de zoom** de tarjeta. Estados agrupados en *Por hacer / En curso / Completado*. |
| Planificación diaria | Sunsama, Akiflow, Amie, TickTick | Una vista **Hoy** que junta agenda, tareas y hábitos; captura rápida con lenguaje natural ("mañana 15:00 #trabajo !alta"); tareas vencidas visibles; siguiente evento con cuenta regresiva. |
| Hábitos | Loop Habit Tracker, Streaks, Habitify, TickTick, Habitica | Registro en menos de 30 s, hábitos de sí/no y de cantidad, frecuencia flexible (días fijos o *X veces por semana*), agrupación por momento del día (rutinas), mapa de calor, **fuerza del hábito** que baja de forma gradual en vez de volver a cero. |

Y de la ciencia: **planes "cuando… entonces…"** (efecto d = 0,65), **una falla aislada no rompe la formación del hábito** (Lally), **las rachas rotas desmotivan, salvo que se puedan reparar** (Silverman y Barasch, 2023), y el **efecto "nuevo comienzo"** de los lunes y principios de mes (Dai, Milkman y Riis, 2014).

Cambios respecto al HTML inicial:
- **Eliminado:** sección *Personas* (CRM de contactos), cumpleaños y los botones *Exportar datos / Importar datos / Cargar ejemplo*.
- **Nuevo:** tablero de estados, panel de detalle con notas, enlaces y checklist, calendario con grilla horaria real, captura rápida, paleta de comandos (Ctrl+K), configuración de estados y etiquetas, modo claro/oscuro.

---

## 2. Referentes analizados

### 2.1 Notion Calendar (antes Cron)

Lo que hace bien:
- **Crear es inmediato:** doble clic en una franja crea un evento; también se puede arrastrar sobre la grilla para definir el rango.
- **Detalle sin salir del calendario:** participantes, enlace de videollamada, ubicación y **documentos/enlaces** adjuntos al evento.
- **Ítems sin hora** aparecen como "todo el día" en la parte superior del día y se pueden **arrastrar a una hora**.
- **Teclado primero:** `T` hoy, `J`/`K` siguiente/anterior semana o mes, flechas para moverse, `N`/`B` siguiente/anterior evento, `Ctrl/⌘ K` mostrar/ocultar fines de semana, `?` ver todos los atajos.
- Vista mensual desde un selector; segunda zona horaria opcional.

Vista Calendario de bases de datos de Notion:
- Cada ítem es una página con propiedades; se elige qué propiedades se ven en la tarjeta.
- **Arrastrar** una tarjeta a otro día la reprograma; estirar sus bordes la hace de varios días.
- Mes por defecto, semana como alternativa; opción "empezar la semana el lunes".

**Adoptamos:** vistas Día / Semana / Mes, crear con clic o arrastrando, botón "+" al pasar sobre un día (patrón de Notion), panel lateral de detalle (tipo *side peek*), arrastrar para reprogramar y para cambiar duración, línea roja de la hora actual, atajos `T`, `J`/`K`, `←`/`→`, `D`/`W`/`M`, `C` (crear), `?`.

### 2.2 Propiedad *Status* de Notion

- Tres **grupos fijos**: *Por hacer*, *En curso*, *Completado*. Dentro de cada grupo se crean estados propios (renombrables y con color).
- Una vista Tablero se agrupa por estado automáticamente.

**Adoptamos:** estados configurables, cada uno perteneciente a un grupo. El grupo define la lógica (una tarea en un estado del grupo *Completado* cuenta como hecha, se tacha y suma al progreso del día).

### 2.3 Trello

- **Listas = etapas** del flujo; tarjetas que se arrastran entre listas.
- **Etiquetas de color** (varias por tarjeta), visibles desde el tablero. Buena práctica: pocas y con significado.
- **Fechas de inicio y vencimiento** con recordatorio; la fecha se marca como completada.
- **Checklists** para dividir el trabajo, con progreso visible ("2/5") en la tarjeta.
- **Adjuntos y enlaces**, **portada** de color, miembros, campos personalizados.
- 2025: nueva parte trasera de tarjeta más compacta, **Inbox** para capturar y **Planner** para arrastrar tarjetas al calendario (bloques de tiempo).

**Adoptamos:** composer "+ Añadir tarjeta" al final de cada columna, etiquetas de color en la tarjeta, insignias (fecha con semáforo, checklist x/y, enlaces, notas), checklist en el detalle, enlaces con título, y la idea de Planner: las mismas tarjetas viven en el calendario.

### 2.4 Taiga

- Columnas del Kanban = **estados** de historia de usuario, editables; un estado marcado como *Cerrado* cuenta como terminado y puede *archivarse* (colapsado por defecto).
- **Límites WIP por estado**: Taiga *no bloquea* pasar el límite, pero muestra un **aviso visual**.
- **Swimlanes** opcionales, columnas y carriles colapsables.
- **Filtros** de inclusión/exclusión con búsqueda, que se pueden guardar.
- **4 niveles de zoom** de tarjeta (compacto, por defecto, detallado, expandido), por usuario.
- Tarjetas con etiquetas de color, puntos, fecha límite y estado **bloqueado** destacado.

**Adoptamos:** límite WIP opcional por estado con aviso ámbar/rojo, bandera **Bloqueado** con motivo, columnas colapsables, filtros (texto, etiqueta, prioridad, fecha) y densidad *Compacta / Detallada*.

### 2.5 Planificadores diarios: Sunsama, Akiflow, Amie, TickTick

- **Sunsama:** ritual guiado de planificación por la mañana (10–15 min), estimación de duración, bloques de tiempo y reflexión al final del día.
- **Akiflow:** captura muy rápida desde una barra de comandos y bloques de tiempo con teclado.
- **Amie:** las tareas están junto al horario; planificar es arrastrar tareas a las horas.
- **TickTick:** tareas, calendario, pomodoro y hábitos en una sola app; las rachas de hábitos viven al lado de las tareas.

**Adoptamos:** la página **Hoy** junta agenda con línea de tiempo, tareas (vencidas, de hoy, sin hora), hábitos del día y lo que está *En curso*; una **captura rápida** con lenguaje natural; y una **paleta de comandos** (`Ctrl/⌘ K`).

### 2.6 Apps de hábitos

| App | Fortaleza | Lo que tomamos |
|---|---|---|
| **Loop Habit Tracker** | Gratis, open source, frecuencias personalizadas, **puntuación de fuerza** del hábito, sin cuenta. | Métrica de **fuerza** que sube y baja de forma gradual: una falla no te devuelve a 0. |
| **Streaks** | Diseño muy simple, pocas acciones, hábitos positivos y negativos. | Registrar con un toque, foco visual en el día. |
| **Habitify** | Datos claros día a día, agrupación por **momento del día**. | Rutinas *Mañana / Tarde / Noche / Cualquier momento*. |
| **TickTick** | Hábitos junto a tareas y calendario. | Hábitos visibles en Hoy y como barra de progreso en el calendario. |
| **Habitica** | Gamificación tipo RPG. | **No** la adoptamos: la app debe sentirse profesional, no un juego. |

Conclusión de reseñas: gana la **simplicidad**; si registrar toma más de ~30 segundos, la gente deja de hacerlo.

---

## 3. Qué dice la ciencia sobre hábitos

1. **Cuánto tarda un hábito (Lally et al., 2009, UCL):** 96 personas; la automaticidad máxima llegó en promedio a los **66 días**, con un rango de **18 a 254**. El "mito de los 21 días" viene de Maxwell Maltz y no tiene base. **Saltarse un día no afectó de forma significativa** la formación del hábito, pero quienes eran muy inconsistentes no lo lograron.
   → Mostramos el progreso hacia ~66 repeticiones como referencia, no como meta rígida, y usamos la regla **"nunca falles dos veces"**.
2. **Intenciones de implementación (Gollwitzer y Sheeran, 2006):** metaanálisis de 94 pruebas; formular planes **"cuando X, entonces haré Y"** tuvo un efecto medio-grande (**d = 0,65**) sobre lograr la meta, por encima de solo tener la intención. Funciona mejor cuando la meta importa de verdad.
   → Cada hábito tiene un campo **Plan** con la estructura "Cuando… → voy a…", y un campo **¿Por qué?** para reforzar la intención.
3. **Rachas rotas (Silverman y Barasch, 2023, *Journal of Consumer Research*):** en 7 estudios, ver una racha intacta aumenta el compromiso; una racha rota lo reduce, sobre todo si la persona se culpa a sí misma, y **el efecto se suaviza cuando la racha se puede reparar**.
   → La racha no se rompe con una sola falla; el día después de fallar el hábito se marca **"Recupéralo hoy"**; los días de descanso/enfermedad se marcan como **Saltar** y no cuentan; y la métrica principal es la **fuerza**, no la racha.
4. **Efecto "nuevo comienzo" (Dai, Milkman y Riis, 2014):** la motivación sube después de hitos temporales (inicio de semana, mes, año). El efecto puede ser corto.
   → Los lunes y el día 1 de cada mes, Hoy muestra un aviso para revisar la semana o el mes.
5. **Versión mínima (regla de los 2 minutos, James Clear):** no es un estudio, pero coincide con lo anterior: mantener la constancia importa más que la intensidad.
   → Cada hábito puede tener una **versión mínima** para días malos, que cuenta para la racha.

---

## 4. Propuesta para la sección de Hábitos

**Modelo:**
- **Tipo:** *Sí/No* (meditar) o *Cantidad* con meta y unidad (8 vasos de agua, 20 páginas).
- **Frecuencia:** todos los días, días específicos (L–V) o **X veces por semana** (cualquier día).
- **Momento del día (rutina):** Mañana, Tarde, Noche o Cualquier momento. Así los hábitos forman rutinas ordenadas.
- **Plan:** "Cuando [ancla]" → "voy a [acción]". **Versión mínima.** **¿Por qué?**
- **Estados de un día:** Hecho, Mínimo (cuenta como hecho), Saltado (no cuenta) o vacío (falla si el día ya pasó).

**Métricas:**
- **Fuerza (0–100 %):** promedio exponencial por repetición programada (vida media ≈ 13 repeticiones). 13 seguidas ≈ 50 %, 30 ≈ 80 %, 66 ≈ 97 %. Una falla resta un poco; nunca vuelve a cero de golpe.
- **Racha "nunca falles dos veces":** una falla aislada pausa la racha, dos seguidas la reinician. En hábitos semanales la racha se cuenta en semanas.
- **Cumplimiento 30 días**, **mejor racha**, **total**, **progreso a 66**.

**Pantallas:**
1. **Semana:** filas = hábitos agrupados por rutina, columnas = los 7 días. Un clic registra; se puede completar días pasados.
2. **Detalle (panel lateral):** métricas, mapa de calor de 26 semanas, plan, versión mínima, por qué, editar/archivar.
3. **Creación:** plantillas de un clic (agua, leer, caminar, meditar, planificar el día, revisión semanal) o un formulario guiado.
4. **En Hoy:** anillo de progreso y lista por rutina; el botón principal marca *Hecho* y el menú permite *Mínimo* o *Saltar*.

---

## 5. Arquitectura de información

| Sección | Para qué | Atajo |
|---|---|---|
| **Hoy** | Qué tengo que hacer hoy: agenda, tareas, hábitos, en curso, vencidas. | `G` luego `H` |
| **Calendario** | Planear días y semanas; crear tareas en la casilla del día. | `G` luego `C` |
| **Tablero** | Ver y mover tareas por estado (Trello/Taiga). | `G` luego `T` |
| **Hábitos** | Rutinas y seguimiento. | `G` luego `B` |
| **Ajustes** | Estados, etiquetas, tema, inicio de semana. | — |

**Tarea** (una sola entidad para calendario y tablero): título, fecha, hora inicio–fin (o todo el día), estado, prioridad, etiquetas, notas, enlaces, checklist, bloqueado (+ motivo), fechas de creación y de completado.

**Estados por defecto:** *Pendiente* (Por hacer) · *En progreso* (En curso) · *En espera* (En curso) · *Hecho* (Completado).
**Etiquetas por defecto:** Trabajo, Personal, Salud, Estudio, Hogar.
**Prioridades:** Urgente, Alta, Media, Baja, Sin prioridad.

**Captura rápida:** `Reunión con Ana mañana 15:00 #trabajo !alta` → título "Reunión con Ana", fecha de mañana, 15:00–16:00, etiqueta Trabajo, prioridad alta. Entiende *hoy, mañana, pasado mañana*, días de la semana, `14:30`, `3pm`, `#etiqueta` y `!urgente/!alta/!media/!baja` (o `!1`–`!4`).

**Atajos globales:** `Ctrl/⌘ K` paleta de comandos · `N` nueva tarea · `?` ayuda de atajos · `Esc` cerrar.
**Calendario:** `T` hoy · `J`/`→` siguiente · `K`/`←` anterior · `D` día · `W` semana · `M` mes · `C` crear.

**Datos:** se guardan en el navegador (localStorage), sin cuentas ni servidores.

---

## 6. Hoja de ruta sugerida (siguientes versiones)

1. **Tareas recurrentes** (diaria, semanal, mensual), como los eventos de Notion Calendar.
2. **Recordatorios** con notificaciones del navegador (PWA instalable).
3. **Sincronización** con Google Calendar y una cuenta en la nube.
4. **Respaldo de datos**: se quitaron Exportar/Importar del menú lateral como pediste; conviene recuperarlo dentro de Ajustes cuando haya sincronización, porque hoy los datos viven solo en este navegador.
5. **Revisión semanal guiada** (estilo Sunsama): qué salió bien, qué mover, hábitos en riesgo.
6. **Estimación de duración y bloques de tiempo**: arrastrar tareas sin hora desde Hoy a la grilla del calendario.

---

## 7. Fuentes

Calendario y Notion
- [Getting started with Notion Calendar](https://www.notion.com/help/guides/getting-started-with-notion-calendar)
- [Notion — Calendar view](https://www.notion.com/help/calendars)
- [Notion — Status property](https://www.notion.com/help/guides/status-property-gives-clarity-on-tasks)
- [Notion — Board view](https://www.notion.com/help/boards)
- [The Sweet Setup — A few months with Notion Calendar](https://thesweetsetup.com/a-few-months-with-notion-calendar/)

Trello y Taiga
- [Trello — New card back](https://support.atlassian.com/trello/docs/new-card-back/)
- [Trello — Add details to cards](https://community.atlassian.com/learning/lesson/add-trello-card-details)
- [Atlassian — Gigantic list of Trello tips](https://www.atlassian.com/blog/trello/gigantic-list-trello-tips)
- [Atlassian — The new Trello is here](https://www.atlassian.com/blog/trello/new-trello-is-here)
- [Fast Company — Trello 2025 redesign](https://www.fastcompany.com/91283192/trello-2025-redesign)
- [Taiga — The 5-min Kanban module overview](https://community.taiga.io/t/the-5-min-kanban-module-overview/122)
- [Taiga — Customisation for your projects](https://community.taiga.io/t/customisation-for-your-projects/127)
- [Taiga](https://taiga.io/)

Planificadores diarios
- [Morgen — Sunsama vs Akiflow](https://www.morgen.so/blog-posts/sunsama-vs-akiflow)
- [Amie — Daily planner apps](https://amie.so/best/daily-planner-apps)
- [Asian Efficiency — Best daily planner apps](https://www.asianefficiency.com/task-management/best-daily-planner-apps-ai/)
- [Zapier — Best time blocking app](https://zapier.com/blog/best-time-blocking-app/)

Apps de hábitos
- [The Meaning Movement — Best habit tracker apps 2026](https://themeaningmovement.com/habit-tracker-app/)
- [Productive Fish — Habit tracking](https://productive.fish/blog/habit-tracking)
- [Habi — Best habit tracker apps (2026)](https://habi.app/insights/best-habit-tracker-apps/)
- [Reclaim — Habit tracker apps](https://reclaim.ai/blog/habit-tracker-apps)

Ciencia
- [UCL — How long does it take to form a habit? (Lally, 2009)](https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit)
- [BPS Research Digest — How to form a habit](https://bps.org.uk/research-digest/how-form-habit)
- [Gollwitzer y Sheeran (2006) — Implementation intentions, metaanálisis](https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f)
- [NCI — Implementation intentions](https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions)
- [CU Boulder — How broken streaks affect consumer decisions (Silverman y Barasch, 2023)](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)
- [Psychology Today — How broken streaks sap motivation](https://www.psychologytoday.com/us/blog/ulterior-motives/202306/how-broken-streaks-sap-motivation)
- [Dai, Milkman y Riis (2014) — The Fresh Start Effect](https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf)
- [Nielsen Norman Group — The fresh-start effect](https://www.nngroup.com/articles/fresh-start-effect/)
- [James Clear — How long does it take to form a new habit](https://jamesclear.com/new-habit)
