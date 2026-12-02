# Ritmo

Planificador personal: **Hoy**, **Calendario** (día, semana, mes), **Tablero** de estados y **Hábitos**.

## Cómo abrirlo

Abre `index.html` con doble clic: es la página de inicio. El botón «Empezar» lleva a la app (`app.html`), que también puedes abrir directamente. No necesita instalación, internet ni cuenta. Funciona en Chrome, Edge, Firefox y Safari actuales.

Para publicarlo, sube la carpeta completa (sin `.claude/` ni `.impeccable/`) a cualquier hosting estático, por ejemplo Netlify, Vercel o GitHub Pages.

## Dónde quedan tus datos

Todo se guarda en el `localStorage` de tu navegador. Si cambias de navegador o borras los datos del sitio, empiezas de cero. La sincronización y el respaldo están en la hoja de ruta de [INVESTIGACION.md](INVESTIGACION.md).

## Estructura

```
index.html              Página de inicio (hero con escena 3D en CSS)
app.html                La aplicación
assets/css/landing.css  Estilos de la página de inicio
assets/css/app.css      Sistema visual de la app (tokens, componentes, modo claro/oscuro)
assets/fonts/           Barlow y Barlow Semi Condensed (auto-alojadas)
assets/js/core.js       Utilidades, iconos, estado y reglas (tareas, hábitos, captura rápida)
assets/js/ui.js         Panel lateral, popovers, menús, paleta de comandos, ayuda
assets/js/view-*.js     Vistas: Hoy, Calendario, Tablero, Hábitos, Ajustes
assets/js/app.js        Navegación, render y atajos de teclado
INVESTIGACION.md        Investigación de referentes y ciencia de hábitos
PRODUCT.md, DESIGN.md   Contexto de producto y sistema de diseño
```

## Atajos

`Ctrl/⌘ K` buscar o crear · `N` nueva tarea · `G` + `H/C/T/B/A` ir a una sección · `?` ayuda.
En el calendario: `T` hoy · `J`/`K` o flechas para moverte · `D`/`W`/`M` día, semana, mes · `C` crear.

## Captura rápida

Escribe en una línea: `Llamar a Laura mañana 3pm #trabajo !alta`. Entiende *hoy, mañana, pasado mañana*, días de la semana, `15 dic`, `12/12`, `15:00`, `3pm`, rangos `9-11am`, `#etiquetas` y `!urgente/!alta/!media/!baja`.
