# Publicar Ritmo con Firebase y GitHub (≈15 minutos, sin instalar nada)

El código ya está listo. Solo faltan los pasos que requieren **tu** cuenta.

## 1. Crear la base de datos en Firebase

1. Entra a <https://console.firebase.google.com> → **Agregar proyecto** → nombre `ritmo` → puedes desactivar Google Analytics → **Crear**.
2. Menú izquierdo **Compilación → Firestore Database** → **Crear base de datos** → modo **producción** → ubicación `southamerica-east1` (o la que prefieras) → **Habilitar**.
3. En Firestore, pestaña **Reglas**: borra todo, pega el contenido de [`firestore.rules`](firestore.rules) y pulsa **Publicar**. Así cada persona solo ve sus propios datos.
4. **Compilación → Authentication** → **Comenzar** → proveedor **Google** → **Habilitar** → elige tu correo de soporte → **Guardar**.
5. Rueda de engranaje → **Configuración del proyecto** → abajo, **Tus apps** → icono **`</>`** (Web) → nombre `ritmo-web` → **Registrar app**. Copia el objeto `firebaseConfig`.
6. Abre [`assets/js/firebase-config.js`](assets/js/firebase-config.js) y reemplaza `null` por ese objeto:

   ```js
   window.RITMO_FIREBASE = { apiKey: "…", authDomain: "…", projectId: "…", storageBucket: "…", messagingSenderId: "…", appId: "…" };
   ```

   Esta configuración no es secreta: Firebase la diseña para ir en la web. La seguridad la dan las reglas del paso 3.

## 2. Subir el código a GitHub

1. Entra a <https://github.com/new> → nombre `ritmo` → **Public** → **Create repository**.
2. En la página del repositorio vacío, haz clic en **uploading an existing file**.
3. Arrastra **el contenido** de la carpeta `Planner` (no la carpeta en sí): `index.html`, `app.html`, `assets/`, los `.md`, `firebase.json`, `firestore.rules`. No hace falta subir `.claude/` ni `.impeccable/`.
4. **Commit changes**.

## 3. Publicar el enlace (GitHub Pages)

1. En el repositorio: **Settings → Pages** → *Source*: **Deploy from a branch** → rama **main**, carpeta **/ (root)** → **Save**.
2. En 1–2 minutos aparece tu enlace: `https://TU-USUARIO.github.io/ritmo/`

## 4. Autorizar el enlace en Firebase

Firebase → **Authentication → Configuración → Dominios autorizados** → **Agregar dominio** → `TU-USUARIO.github.io`.

Listo. Abre `https://TU-USUARIO.github.io/ritmo/`, pulsa **Empezar**, y en la barra lateral (o en **Ajustes → Cuenta y sincronización**) toca **Iniciar sesión con Google**. Tus datos actuales se suben a la nube y se sincronizan en todos tus dispositivos.

## Cómo funciona la sincronización

- Sin sesión, Ritmo sigue funcionando y guarda en el navegador.
- Al iniciar sesión: si la nube tiene datos más recientes, se cargan; si no, se suben los del navegador.
- Cada cambio se guarda en la nube en menos de un segundo y llega en vivo a tus otros dispositivos abiertos.
- Los datos viven en Firestore en `users/{tu-id}`. El plan gratuito de Firebase sobra para uso personal.
