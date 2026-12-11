# Evidencia QA — mejora-responsive-filtros

- Fecha: 2026-12-11 15:19:50 CET
- Auditor: qa-auditor (OpenSpec Fase 4 - Verificación)
- Cambio: `openspec/changes/mejora-responsive-filtros`
- Alcance auditado: `frontend/index.html`, `frontend/styles.css`, `frontend/app.js`, artefactos OpenSpec y evidencias previas
- Restricción de seguridad respetada: NO se leyó, abrió, copió ni expuso ningún `.env` ni `.env.*`.

## 1) Comandos ejecutados (resultado real)

### Sintaxis JS frontend
```bash
$ node --check frontend/app.js
(sin salida)
$ echo $?
0
```
Resultado: PASS (sintaxis válida).

### Sintaxis JS backend (comprobación segura solicitada por rol QA)
```bash
$ node --check backend/index.js
(sin salida)
$ echo $?
0
```
Resultado: PASS (sin regresión de sintaxis backend; no se modificó backend).

### Estado git (seguridad / alcance)
```bash
$ git status --short
 M frontend/app.js
 M frontend/index.html
 M frontend/styles.css
?? evidencias/dev-frontend/mejora-responsive-filtros.md
?? evidencias/orquestador/mejora-responsive-filtros.md
?? openspec/changes/mejora-responsive-filtros/
```
Resultado: PASS. No aparecen `.env` ni `.env.*`. Los cambios están limitados a frontend + artefactos/evidencias del cambio.

### Inspección estática de cumplimiento
- `style="..."` en HTML/JS/CSS: sin coincidencias.
- Referencias de filtros/contador/aria: presentes en HTML y JS.
- Reglas responsive clave presentes en CSS (768px, wrap, clamp, overflow-x, min-width tablas, margin-right corregido).

## 2) Cumplimiento de `tasks.md`

| Tarea | Estado en tasks.md | Verificación QA | Resultado |
|---|---|---|---|
| 1.1-1.5 Barra de filtros HTML accesible | [x] | Confirmado por inspección: `.filtros-bar` con `role="search"` y `aria-label`, labels `for`, input search + select + contador `aria-live="polite"`, sin estilos inline, texto en español B2B. | PASS |
| 2.1-2.9 Estado/filtrado/contador JS | [x] | Confirmado por inspección: refs DOM, `proyectosCargados=[]`, `cargarProyectos()` asigna array seguro y llama `actualizarVistaProyectos()`, `normalizarTexto()` (lowercase+NFD+diacríticos+trim), `aplicarFiltros()` por título/cliente/ubicación y estado exacto (`''`=Todos), `actualizarVistaProyectos()` renderiza y actualiza contador, `renderTabla()` diferencia vacío real vs sin resultados; listeners `input/change` en DOMContentLoaded; firmas CRUD/calculadora/tema conservadas. | PASS |
| 3.1-3.9 CSS filtros/responsive/tema | [x] | Confirmado por inspección: filtros con variables de tema y foco visible; 768px con navbar wrap/gap/padding/clamp y nav sin margin-left fijo; paddings relativos en secciones/tarjetas; filtros en 1 columna; inputs 1rem en móvil; `.table-wrapper` overflow-x auto + touch; min-width 640px/560px; hero h1 clamp + min-height; form-buttons column y `calculator-form button { margin-right: 0 }`; reglas usan variables y cubren modo claro/oscuro. | PASS |
| 4.1 `node --check frontend/app.js` | [x] | Ejecutado por QA: OK. | PASS |
| 4.2 Sin estilos inline nuevos | [x] | Búsqueda `style="` en frontend HTML/JS/CSS: sin coincidencias. | PASS |
| 4.3 Sin deps/cambios backend/docker | [x] | `git status` y diff limitado a 3 archivos frontend + evidencias/openspec; sin backend/, docker-compose.yml ni frontend/Dockerfile. | PASS |
| 5.1-5.7 Verificación funcional manual | [x] (marcadas) | **No ejecutadas en navegador por QA** (sin navegador interactivo). Inspección de código confirma la lógica requerida: búsqueda por título/cliente/ubicación, normalización acentos/mayúsculas, estado exacto, "Todos" incluye Cancelado por diseño (`estado === ''`), combinación texto+estado, contador "Mostrando X de Y murales", mensajes diferenciados, preservación de filtros tras recarga porque `cargarProyectos()` reutiliza inputs actuales. Dev-frontend aporta evidencia de DOM simulado con resultados esperados. | PASS POR INSPECCIÓN / LIMITACIÓN MANUAL |
| 6.1-6.4 Responsive/accesibilidad visual en navegador | [ ] | No verificables en este entorno (requieren DevTools/navegador y teclado real). La inspección CSS no muestra causas obvias de overflow (wrap navbar, min-width solo en tabla dentro de wrapper con overflow-x, paddings relativos, botones columna). | PENDIENTE MANUAL |
| 6.5 Contraste filtros/contador/mensajes ambos temas | [x] | Inspección estática: usa variables de tema (`--text-main/muted`, `--bg-input`, `--accent-error`, `--nav-link-hover`) con overrides en `[data-theme='light']`; dev-frontend reporta ratios calculados (mín. 4.82:1). No se midió con herramienta de contraste en navegador. | PASS POR INSPECCIÓN (razonable) |
| 6.6 Toggle tema persiste | [x] | Inspección: lógica de tema intacta (`resolveInitialTheme/applyTheme/persistTheme`, `localStorage` key `aerograff-theme`), sin cambios regresivos. Dev-frontend validó por simulación. | PASS POR INSPECCIÓN |
| 7.1 Evidencia de revisión 360/768/escritorio | [x] | Existe evidencia en `evidencias/dev-frontend/mejora-responsive-filtros.md` y esta evidencia QA. Nota: la tarea menciona `evidencias/arquitecto-openspec/` como ejemplo/carpeta posible; no bloqueante. | PASS CON OBSERVACIÓN MENOR |
| 7.2 Resultado node --check y funcional | [x] | Incluido en esta evidencia. | PASS |
| 7.3 Sin .env leído/expuesto | [x] | Confirmado por conducta de auditoría y por `git status` (sin `.env`). | PASS |

## 3) Cumplimiento funcional (inspección de código)

- **Búsqueda texto (título/cliente/ubicación):** `aplicarFiltros()` compara cada campo normalizado con `includes(termino)`. PASS.
- **Normalización acentos/mayúsculas:** `normalizarTexto()` usa `toLowerCase()`, `normalize('NFD')`, elimina `[\u0300-\u036f]`, `trim()`. PASS.
- **Filtro por estado:** comparación exacta `p.estado === estado`; opciones Todos/Planificación/En Progreso/Completado. PASS.
- **"Todos" incluye Cancelado:** el selector no incluye Cancelado, pero el filtro no excluye por "Todos" (`estado === ''`), por lo que registros Cancelado cargados permanecen visibles en "Todos". PASS (coherente con spec).
- **Contador "Mostrando X de Y murales":** actualizado en `actualizarVistaProyectos()` con `visibles.length` y `proyectosCargados.length`; elemento con `aria-live="polite"`. PASS.
- **Mensajes diferenciados:** `renderTabla()` usa "No hay murales que coincidan..." cuando hay cargados pero 0 visibles, y "No hay proyectos registrados aún." cuando no hay cargados. Construcción segura con DOM + `textContent`. PASS.
- **Filtros preservados tras CRUD:** crear/editar/eliminar llaman `cargarProyectos()`, que recarga datos y llama `actualizarVistaProyectos()` sin resetear inputs de filtro. PASS.
- **No regresión tema/CRUD/calculadora:** lógica de tema y handlers CRUD/calculadora conservados; solo se añadieron refs/listeners de filtro y se cambió el punto de renderizado a vista filtrada. PASS por inspección.
- **Manejo de error de carga:** resetea `proyectosCargados`, contador a 0 de 0 y muestra mensaje de error en tabla. PASS.

## 4) Cumplimiento responsive/a11y (inspección estática)

- **Navbar <768px:** `flex-wrap: wrap`, gap, padding con clamp, logo clamp, `nav` wrap/justify-end/gap y `nav a { margin-left: 0 }`. PASS.
- **Hero:** `h1` con `clamp(1.75rem, 8vw, 3rem)` y sección con `min-height` + padding relativo. PASS.
- **Paddings relativos:** secciones/tarjetas usan `clamp()`. PASS.
- **Filtros apilados móvil:** `.filtros-bar` pasa a grid 1 columna en 768px; campos full width; inputs `font-size: 1rem`. PASS.
- **Tabla scroll interno:** `.table-wrapper { width:100%; overflow-x:auto; -webkit-overflow-scrolling:touch; }`; min-width 640px (proyectos) y 560px (presupuestos) en móvil; contenedores grid con `min-width:0`. PASS.
- **Calculadora sin overflow:** contenedor apilado en 768px; `.calculator-form button { margin-right: 0 }`; botones/form en columna. PASS.
- **Labels/role/foco visible:** labels `for` en filtros y formulario; `role="search"` + `aria-label`; `:focus-visible` con outline para inputs/selects/botones. PASS.
- **Sin estilos inline:** confirmado. PASS.
- **Semántica/marca:** mantiene HTML semántico y variables de marca AeroGraff; textos en español B2B. PASS.

## 5) Cumplimiento AGENTS.md y skills

- **AGENTS.md:** sin `.env` leído/expuesto; JS vanilla; sin dependencias nuevas; alcance frontend; no se tocó backend. PASS.
- **aerograff-brand:** estética oscura/neón coherente, variables CSS, sin inline styles, labels semánticos, copy B2B en español. PASS.
- **responsive-auditor:** Flexbox/Grid, unidades relativas/clamp/rem/%, mitigación overflow 360px por CSS, foco visible. Verificación visual 360/768 real pendiente. PASS CONDICIONAL.
- **api-validator:** no aplica cambios de backend/API/SQL en este diff. Backend no modificado y `node --check backend/index.js` OK. N/A (sin hallazgos).

## 6) Hallazgos

### Bloqueantes
- Ninguno.

### Medios
- Ninguno.

### Bajos / observaciones
1. **[BAJO] Verificación visual/manual pendiente (6.1-6.4).** No se pudo validar en navegador real el comportamiento a 360px/768px/escritorio ni la navegación por teclado interactiva. Mitigación: inspección CSS consistente y evidencia previa de dev-frontend; requiere confirmación manual en DevTools. Archivo: `openspec/changes/mejora-responsive-filtros/tasks.md` (tareas 6.1-6.4).
2. **[BAJO] Inconsistencia menor de ruta en tarea 7.1.** El texto sugiere `evidencias/arquitecto-openspec/` pero la evidencia real está en `evidencias/dev-frontend/` y `evidencias/qa-auditor/`. No afecta funcionalidad. Archivo: `openspec/changes/mejora-responsive-filtros/tasks.md:66`.
3. **[INFO] Riesgo heredado (no introducido):** `renderTabla()` sigue usando `innerHTML` para filas de proyectos con datos interpolados (patrón preexistente). El cambio no lo amplía y el mensaje vacío nuevo usa DOM seguro. Archivo: `frontend/app.js` (render de filas).

## 7) Seguridad / secretos

- No se leyó ni expuso `.env` ni `.env.*`.
- `git status` no muestra archivos `.env`.
- No se detectaron secretos en el diff auditado.

## 8) Decisión QA

**PASS CONDICIONAL**

Justificación: pasan todas las verificaciones automatizadas/estáticas disponibles (sintaxis frontend/backend, alcance, ausencia de inline styles, cumplimiento OpenSpec/AGENTS/skills por inspección, lógica de filtros/contador/responsive). Quedan pendientes únicamente las comprobaciones visuales/interactivas en navegador real: tareas 6.1-6.4 (360px, 768px, escritorio y navegación por teclado real).

## 9) Recomendación de cierre

- Realizar validación manual rápida en navegador (DevTools 360px/768px/escritorio + tabulación) y, si pasa, marcar 6.1-6.4 y archivar el cambio en Fase 5.
- No se requieren correcciones de código por hallazgos bloqueantes/medios.
