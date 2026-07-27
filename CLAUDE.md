# Proyecto: Gestión de Farmacia — Hospital Itaembé Guazú

App web para la gestión de la farmacia hospitalaria: **recetas, pacientes, productos,
plantillas de medicación, seguimiento y dashboard** analítico. La usa el personal de farmacia.

> **El usuario NO es técnico.** Explicar todo paso a paso ("para dummies"), sin asumir
> conocimientos de git, terminal, npm ni VS Code. Confirmar antes de pasos irreversibles
> (git push, deploy, borrar datos). Responder en español.

## ⚠️ Seguridad — datos de pacientes (PENDIENTE)

La base contiene **datos personales de pacientes** (tabla `pacientes`: DNI, CUIL, nombres,
teléfono) y actualmente **NO tiene ninguna protección**: repositorio público + clave pública +
**RLS deshabilitado** en todas las tablas + sin login. Cualquiera con el link puede leer y
modificar todo. **Pendiente prioritario:** agregar login (Supabase Auth) y políticas RLS
("opción B"). No habilitar RLS sin crear políticas primero (dejaría la app sin acceso).

## Enlaces y datos clave

- **App publicada:** https://hbmacaya-cyber.github.io/farmacia-hig/
- **Repositorio GitHub:** https://github.com/hbmacaya-cyber/farmacia-hig (público)
- **Supabase project id:** `guukvxuztslquwrvatsf` (proyecto "farma-app", org `zkcxkwvzrtzcnxeyyxjj`,
  cuenta hbmacaya@gmail.com). Es un proyecto Supabase DISTINTO al de esterilización.

## Stack

- Frontend estático: **Vite + JavaScript vanilla** (sin frameworks) + **Chart.js** (dashboard).
- Backend: **Supabase**, accedido por **API REST directa** (no usa la librería
  `@supabase/supabase-js`). Ver el helper `sb(method, table, data, params)` en `src/supabase.js`.
- Hosting: **GitHub Pages**, desplegado por **GitHub Actions** en cada push a **`main`**.

## Cómo correr el proyecto en una PC

1. Requisitos: **Node.js**, **Git**, opcionalmente **VS Code**.
2. Clonar: `git clone https://github.com/hbmacaya-cyber/farmacia-hig.git`
3. Crear **`.env`** en la raíz (NO está en el repo). Ver `.env.example`:
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Claude puede regenerarlo con las
   herramientas MCP de Supabase (get_project_url + get_publishable_keys del proyecto farma-app).
4. `npm install`
5. `npm run dev` → abre en `http://localhost:5173/farmacia-hig/` (subcarpeta por el `base` de `vite.config.js`).

## Cómo se publica en internet

- Cualquier `git push` a **`main`** dispara `.github/workflows/deploy.yml` → build + GitHub Pages (1-2 min).
  (Ojo: la rama de deploy es `main`, a diferencia del proyecto de esterilización que usa `master`.)
- Credenciales de Supabase inyectadas desde **GitHub Secrets** (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- Tras publicar, si el navegador muestra la versión vieja: **Ctrl + F5**.

## Estructura de la app (`src/`)

- `main.js` — navegación por pestañas (hash routing). Expone `window.nav(view)`.
- `supabase.js` — helper `sb()` para la API REST de Supabase (PostgREST).
- `util.js` — helpers compartidos.
- `style.css` — estilos.
- `views/recetas.js` — ABM y flujo de recetas.
- `views/pacientes.js` — ABM de pacientes.
- `views/plantillas.js` — plantillas de medicación por paciente.
- `views/productos.js` — catálogo de productos (`listado_productos`).
- `views/dashboard.js` — KPIs y gráficos (Chart.js).
- `views/seguimiento.js` — seguimiento del estado de las recetas.
- `views/datos.js` — utilidades de datos / importación / mantenimiento.

## Modelo de datos (Supabase, esquema `public`)

- `pacientes` (id, **dni** ÚNICO, apellidos, nombres, telefono, cuil).
- `listado_productos` (id, categoria, producto) — catálogo maestro de productos.
- `plantillas` (id, paciente_id → pacientes, nombre) — plantilla de medicación de un paciente.
  Índice ÚNICO `plantillas_paciente_nombre_uniq` sobre `(paciente_id, lower(btrim(nombre)))`:
  un paciente no puede tener dos plantillas con el mismo nombre (sin distinguir
  mayúsculas ni espacios). La app además avisa antes de intentar guardar.
- `plantillas_productos` (id, plantilla_id → plantillas, producto_id, categoria, producto,
  cantidad, **origen_producto** ∈ 'GEMPRO' | 'Farmacia HIG').
- `recetas` (id, plantilla_id, paciente_id, fecha_recepcion, medico, diagnostico, fecha_envio,
  fecha_disponible, fecha_retiro, observaciones, **estado** [columna generada]).
- `recetas_productos` (id, receta_id → recetas, producto_id, categoria, producto, cantidad, origen_producto).

### Productos de la receta (trigger automático)

Al insertar en `recetas`, el trigger `trg_copiar_productos_receta` (función
`copiar_productos_desde_plantilla`) copia los `plantillas_productos` de la plantilla elegida
a `recetas_productos`. Por eso el paso 3 ("Detalles") del asistente permite editar los
productos de la plantilla: lo que quede ahí es lo que se copia a la receta.

### Estado de una receta (columna generada, automática)

`Inicio` (default) → `Enviado` (tiene fecha_envio) → `Recibido` (tiene fecha_disponible) →
`Retirado` (tiene fecha_retiro). No se escribe a mano: se deriva de las fechas cargadas.

## Gotchas (¡importante!)

- **Windows PowerShell + `gh secret set`:** NUNCA usar `"valor" | gh secret set NOMBRE`
  (el pipe agrega BOM y corrompe el secreto → error runtime "Failed to execute 'set' on
  'Headers': String contains non ISO-8859-1 code point"). Usar SIEMPRE
  `gh secret set NOMBRE --body "valor"`.
- Cambios de esquema en Supabase: preferir `apply_migration` (DDL) sobre `execute_sql`.
- Rama de deploy = **`main`** (no `master`).

## Proyecto hermano

Existe otro proyecto del mismo usuario y hospital: **esterilizacion-hig** (stock de material
esterilizado), con el mismo stack pero Supabase y repo separados. Mismas convenciones de trabajo.
