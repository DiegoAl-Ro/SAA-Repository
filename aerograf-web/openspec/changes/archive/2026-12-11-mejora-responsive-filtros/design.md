# Design — mejora-responsive-filtros

## Context

La tabla de "Murales Registrados" se renderiza dinámicamente: `cargarProyectos()` hace `fetch(API_URL)`, guarda `result.data` y llama a `renderTabla(result.data)`, que reconstruye `#tabla-proyectos-body` fila a fila. No existe estado en memoria de los proyectos ni ninguna capa intermedia entre la carga y el render, por lo que hoy no hay un punto natural para filtrar sin volver a pedir datos al backend.

El CSS ya dispone de un sistema de variables (`:root` oscuro y `:root[data-theme='light']` claro) y de un `.table-wrapper` con `overflow-x: auto`. Las media queries existentes (`max-width: 900px` y `max-width: 768px`) solo cambian `grid-template-columns` a una columna; no ajustan padding, navbar, ancho mínimo de tabla ni tamaños de tipografía, lo que provoca compresión y desbordes en 360px.

## Goals / Non-Goals

**Goals:**
- Añadir búsqueda y filtro por estado en cliente, en tiempo real, sobre los datos ya cargados.
- Mostrar un contador accesible de resultados visibles.
- Diferenciar "sin resultados de filtro" de "sin proyectos".
- Corregir el layout móvil (< 768px) y validar a 360px sin desbordes.
- Conservar tema claro/oscuro, CRUD y calculadora intactos.

**Non-Goals:**
- Consultas filtradas al backend o paginación.
- Cambiar el contrato de la API o la base de datos.
- Incluir "Cancelado" como opción del selector de filtro.
- Reescribir la seguridad de renderizado existente (semitiga parcialmente y se documenta).

## Decisions

### 1. Estado en cliente y punto de inserción del filtrado

**Decision**: Introducir una variable de módulo `let proyectosCargados = [];` en `frontend/app.js`. `cargarProyectos()` asignará `proyectosCargados = Array.isArray(result.data) ? result.data : []` y, en lugar de llamar directamente a `renderTabla(result.data)`, llamará a `actualizarVistaProyectos()`. `renderTabla(lista)` se mantiene con la misma firma y solo pinta la lista recibida.

**Rationale**: Un único punto de verdad (`proyectosCargados`) permite filtrar sin nuevas peticiones y mantiene `renderTabla` reutilizable. Las funciones de creación/edición/eliminación ya invocan `cargarProyectos()`, por lo que tras cada mutación el filtro se reaplica automáticamente con los inputs actuales.

**Alternativa descartada**: Filtrar el DOM ocultando `<tr>` con `display:none`. Rechazada porque complica el contador y el mensaje de sin resultados, y mezcla estado de datos con presentación.

### 2. Normalización de búsqueda (case-insensitive y sin acentos)

**Decision**: `normalizarTexto(str)` devuelve `String(str ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()`. La búsqueda compara `normalizarTexto(p.titulo + ' ' + p.cliente + ' ' + p.ubicacion)` con `normalizarTexto(termino)`. Se evalúa cada campo por separado para evitar falsos positivos por concatenación.

**Rationale**: El usuario escribe "ubicacion" o "MADRID" y debe encontrar "Ubicación" / "Madrid". Mejora la usabilidad B2B sin coste relevante.

### 3. Lógica de filtrado y contador

**Decision**:

```js
function aplicarFiltros() {
  const termino = normalizarTexto(filtroTexto ? filtroTexto.value : '');
  const estado = filtroEstado ? filtroEstado.value : '';
  return proyectosCargados.filter((p) => {
    const coincideTexto = termino === '' ||
      normalizarTexto(p.titulo).includes(termino) ||
      normalizarTexto(p.cliente).includes(termino) ||
      normalizarTexto(p.ubicacion).includes(termino);
    const coincideEstado = estado === '' || p.estado === estado;
    return coincideTexto && coincideEstado;
  });
}

function actualizarVistaProyectos() {
  const visibles = aplicarFiltros();
  renderTabla(visibles);
  if (contadorResultados) {
    contadorResultados.textContent = `Mostrando ${visibles.length} de ${proyectosCargados.length} murales`;
  }
}
```

`renderTabla(proyectos)` mantiene el caso vacío actual y añade la distinción:

- `proyectosCargados.length > 0` y `proyectos.length === 0` → "No hay murales que coincidan con la búsqueda o el filtro."
- `proyectosCargados.length === 0` → "No hay proyectos registrados aún."

**Rationale**: Filtro O(n) trivial para el volumen esperado; el contador siempre se actualiza en el mismo punto que el render, evitando desincronización.

**Edge case — Cancelado**: el selector de filtro solo ofrece Todos / Planificación / En Progreso / Completado, tal como pide la solicitud. Un proyecto con estado "Cancelado" solo aparece con "Todos" (`estado === ''`), nunca al seleccionar un estado concreto. Esto es coherente y se documenta en `spec.md`.

### 4. Estructura HTML de la barra de filtros y accesibilidad

**Decision**: Insertar entre `<h3>Murales Registrados</h3>` y `.table-wrapper`:

```html
<div class="filtros-bar" role="search" aria-label="Filtrar murales registrados">
  <div class="filtro-campo">
    <label for="filtro-texto">Buscar mural</label>
    <input type="search" id="filtro-texto" placeholder="Título, cliente o ubicación" autocomplete="off">
  </div>
  <div class="filtro-campo">
    <label for="filtro-estado">Estado</label>
    <select id="filtro-estado">
      <option value="">Todos</option>
      <option value="Planificación">Planificación</option>
      <option value="En Progreso">En Progreso</option>
      <option value="Completado">Completado</option>
    </select>
  </div>
  <p id="contador-resultados" class="filtros-contador" aria-live="polite">Mostrando 0 de 0 murales</p>
</div>
```

- `label` visibles y asociados por `for`.
- `role="search"` y `aria-label` en el contenedor.
- `aria-live="polite"` en el contador para anunciar cambios sin interrumpir.
- Los controles son nativos (`input type="search"`, `select`), por lo que la navegación por teclado es funcional.
- Estilos con variables de tema; sin estilos en línea.

**Rationale**: Cumple `aerograff-brand` (HTML semántico, labels accesibles) y `responsive-auditor` (accesibilidad y teclado).

### 5. Listeners y ciclo de vida

**Decision**: En `DOMContentLoaded`, tras obtener referencias, registrar:

```js
filtroTexto.addEventListener('input', actualizarVistaProyectos);
filtroEstado.addEventListener('change', actualizarVistaProyectos);
```

**Rationale**: `input` cubre escritura/pegado/limpieza en tiempo real; `change` es suficiente para el `select`. Los filtros permanecen en los inputs tras `cargarProyectos()`, por lo que se preservan tras crear/editar/eliminar.

### 6. Estrategia CSS responsive (< 768px y 360px)

**Decision**: Reforzar la media query existente y añadir ajustes específicos, usando variables y unidades relativas:

- **Navbar**: `flex-wrap: wrap`, `gap`, padding lateral reducido y logo con `font-size: clamp(1.1rem, 5vw, 1.5rem)`. En `nav` de móvil: `flex-wrap: wrap`, `justify-content: flex-end`, `gap: .5rem` y anular `margin-left` de los enlaces para que no se solapen.
- **Hero**: `h1` con `font-size: clamp(1.75rem, 8vw, 3rem)` y `height` de sección a `min-height` para evitar recortes.
- **Secciones**: padding vertical/horizontal reducido con `clamp()` (p. ej. `padding: clamp(2rem, 6vw, 4rem) clamp(1rem, 4vw, 5%)`).
- **Tarjetas** (`.form-card`, `.table-card`, `.calculator-form-card`, `.calculator-results-card`): padding reducido en móvil (≈ `1.25rem`).
- **Barra de filtros**: en móvil `display: grid; grid-template-columns: 1fr;` (campos apilados), inputs a ancho completo.
- **Tabla**: `.table-wrapper { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }` y `table { min-width: 640px; }` (proyectos) / `560px` (presupuestos) para que el scroll ocurra dentro del wrapper y no comprima celdas ni desborde la página.
- **Botones de formulario**: `.form-buttons { flex-direction: column; }` en móvil; corregir la regla `.calculator-form button { margin-right: .5rem; }` que sumada a `gap` provoca desborde, fijando `margin-right: 0` y botones a ancho completo.
- **Inputs/selects**: `font-size: 1rem` (16px) en móvil para evitar el zoom automático de iOS.
- **Seguridad de layout**: `img { max-width: 100%; }` y evitar anchos fijos mayores que el viewport.
- **Tema**: todas las reglas nuevas usan `var(--bg-card)`, `var(--bg-input)`, `var(--border-color)`, `var(--text-main)`, `var(--text-muted)`, `var(--accent-cyan)`, para preservar `ui/light-mode`.

**Rationale**: Ataca las causas reales del desborde (navbar sin wrap, tabla sin ancho mínimo, paddings fijos y márgenes de botones) en lugar de ocultar el overflow globalmente.

### 7. Preservación de funciones existentes

- `renderTabla` conserva la firma y el markup de filas (editar/eliminar siguen funcionando).
- `prepararEdicion` y `eliminarProyecto` no se tocan.
- `calcularPresupuesto`, `enviarCalculadora`, `cargarPresupuestos` y `renderTablaPresupuestos` no se tocan.
- La lógica de tema (`resolveInitialTheme`, `applyTheme`, `persistTheme`) no se toca.

## Data / Contracts

| Elemento | Tipo | Contrato |
|---|---|---|
| `#filtro-texto` | `<input type="search">` | valor string, dispara `input` |
| `#filtro-estado` | `<select>` | valores `''`, `Planificación`, `En Progreso`, `Completado`; dispara `change` |
| `#contador-resultados` | `<p aria-live="polite">` | texto "Mostrando X de Y murales" |
| `proyectosCargados` | `Array<Proyecto>` | copia de `result.data`, fuente del filtrado |
| `renderTabla(lista)` | función | pinta `lista` y gestiona estados vacíos |

Sin cambios en el contrato de la API (`GET/POST/PUT/DELETE /api/proyectos`, `/api/presupuestos`).

## Risks / Trade-offs

- **[Riesgo] Filtrado 100% cliente no escala a datasets muy grandes.** → Mitigación: volumen actual reducido; si crece, se podrá mover el filtro al backend en un cambio futuro (fuera de alcance).
- **[Riesgo] Una nueva coincidencia no aparece si no cumple el filtro activo tras crear un proyecto.** → Mitigación: el contador y el mensaje de sin resultados informan al usuario; el filtro se mantiene visible y puede limpiarse.
- **[Riesgo] `min-width` de tabla podría introducir scroll horizontal si el wrapper no está bien contenido.** → Mitigación: el scroll se limita a `.table-wrapper` (`overflow-x:auto`); se verifica que `body` no desborde a 360px.
- **[Riesgo heredado] `renderTabla` usa `innerHTML` con datos de proyecto.** → No se amplía el riesgo con este cambio; se documenta como deuda de seguridad separada (no se corrige aquí por estar fuera de alcance).
- **[Trade-off] "Cancelado" no está en el filtro.** → Decisión explícita de la solicitud; sigue accesible bajo "Todos" para no ocultar datos existentes.

## Migration Plan

Cambio aditivo y reversible en tres archivos (`index.html`, `styles.css`, `app.js`). Sin migración de datos ni despliegue especial. Rollback = revertir los tres archivos. `frontend/Dockerfile` y `docker-compose.yml` no cambian.

## Verification Plan

1. `node --check frontend/app.js` sin errores.
2. Manual (Chrome DevTools) a 360px, 768px y escritorio:
   - Sin scroll horizontal de página.
   - Navbar sin solapes; CRUD apilado; tabla con scroll interno limpio; calculadora usable.
3. Funcional:
   - Búsqueda por título, cliente y ubicación; mayúsculas/minúsculas y acentos.
   - Filtro por cada estado; "Todos" incluye Cancelado.
   - Contador correcto y anunciado (`aria-live`).
   - Mensaje de sin resultados vs. sin proyectos.
4. Regresión: tema claro/oscuro, crear/editar/eliminar proyecto, calcular/enviar presupuesto, carga de presupuestos guardados.
5. Accesibilidad: foco por teclado en buscador/selector, labels asociados, contraste en ambos temas.

## Open Questions

Ninguna bloqueante. Las decisiones de alcance (filtro en cliente, exclusión de "Cancelado" del selector) están resueltas.
