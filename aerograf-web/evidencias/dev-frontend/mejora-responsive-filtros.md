# Evidencia — mejora-responsive-filtros (dev-frontend)

Fecha: 2026-12-11
Cambio OpenSpec: `openspec/changes/mejora-responsive-filtros`

## Archivos implementados

- `frontend/index.html`: barra de filtros accesible sobre la tabla de murales (`role="search"`, labels asociados, buscador, selector de estado y contador con `aria-live="polite"`).
- `frontend/app.js`: estado `proyectosCargados`, `normalizarTexto()`, `aplicarFiltros()`, `actualizarVistaProyectos()`, listeners de filtrado y mensajes diferenciados de sin resultados / sin proyectos.
- `frontend/styles.css`: estilos de filtros con variables de tema, foco visible, scroll interno de tablas, navbar/hero/secciones/tarjetas/botones adaptados a móvil y refuerzo de contraste de foco.

## Verificación técnica

- `node --check frontend/app.js`: sin errores de sintaxis.
- Búsqueda de estilos en línea (`style=`) en `frontend/index.html` y `frontend/app.js`: sin coincidencias.
- Sin cambios en `backend/`, `docker-compose.yml`, `frontend/Dockerfile` ni dependencias.
- No se leyó ni expuso ningún `.env` o `.env.*`.

## Verificación funcional (lógica real de `app.js` en DOM simulado)

Casos ejecutados con el `app.js` real y resultados correctos:

| Caso | Resultado |
|---|---|
| Sin filtros muestra todos | 4 de 4 murales |
| Búsqueda por título/ubicación (`madrid`) | 1 de 4 murales |
| Búsqueda sin acentos/minúsculas (`malaga` → Málaga) | 1 de 4 murales |
| Búsqueda por cliente (`CYBERCORP`) | 1 de 4 murales |
| Filtro por estado (`En Progreso`) | 1 de 4 murales |
| "Todos" incluye estado Cancelado | 4 de 4 murales |
| Texto + estado combinados | 1 de 4 murales |
| Mensaje de sin resultados | "No hay murales que coincidan con la búsqueda o el filtro." |
| Mensaje de listado vacío | "No hay proyectos registrados aún." |
| Filtros preservados tras recargar datos | 2 de 5 murales |
| Tema claro aplicado y persistido | `data-theme="light"`, almacenamiento y `resolveInitialTheme()` correctos |
| Tema oscuro aplicado y persistido | `data-theme="dark"`, almacenamiento y `resolveInitialTheme()` correctos |

## Verificación responsive y accesibilidad (estática)

- .filtros-bar usa Flexbox en escritorio y Grid de una columna en `max-width: 768px`; campos e inputs a ancho completo.
- Navbar con `flex-wrap`, `nav` con wrap y `margin-left: 0` en móvil; logo con `clamp()`.
- Hero con `min-height` y `h1` con `clamp()`; secciones y tarjetas con padding relativo.
- `.table-wrapper` con `width: 100%`, `overflow-x: auto` y `-webkit-overflow-scrolling: touch`; tablas con `min-width` de 640px (proyectos) y 560px (presupuestos) en móvil.
- Contenedores Grid con `min-width: 0` para evitar que la tabla fuerce el ancho de la página.
- `.form-buttons` apilado en móvil y botones a ancho completo; `margin-right` de botones de calculadora corregido.
- Labels asociados a inputs/selects, controles nativos y foco visible con `focus-visible`; contador con `aria-live="polite"`.
- Contraste de los elementos nuevos en ambos temas: texto secundario mínimo 5.54:1; mensajes de error 4.82:1 en oscuro y 5.44:1 sobre input claro; foco claro sobre blanco 6.22:1.

## Remanente

- La revisión visual interactiva en navegador a 360px/768px/escritorio (DevTools) y la navegación real por teclado no pudieron ejecutarse en este entorno sin navegador headless funcional. Las tareas 6.1–6.4 quedan pendientes de esa comprobación manual; la verificación estática del CSS y de la estructura no muestra causas de desbordamiento horizontal.
