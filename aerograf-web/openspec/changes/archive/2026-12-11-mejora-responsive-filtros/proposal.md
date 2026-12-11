# Proposal — mejora-responsive-filtros

## Why

El panel de control de AeroGraff AI (`#proyectos`) ya permite listar, crear, editar y eliminar murales, pero la tabla "Murales Registrados" no ofrece ninguna forma de localizar un proyecto cuando el listado crece: el usuario debe recorrer visualmente todas las filas. Además, la interfaz actual presenta problemas de adaptación en móvil (< 768px): la navbar, el layout del CRUD (formulario + tabla), la tabla ancha y la calculadora de presupuestos pueden desbordar, comprimirse o quedar cortados en pantallas de 360px.

Este cambio busca dos objetivos de valor directo para el usuario B2B (ayuntamientos, agencias y marcas):

1. Localizar murales de forma inmediata con búsqueda de texto y filtro por estado, con contador de resultados visibles.
2. Garantizar una experiencia móvil limpia, sin desbordes ni superposiciones, preservando la identidad visual AeroGraff (oscuro/neón + modo claro) y todas las funciones existentes.

## What Changes

- **Barra de filtros** encima de la tabla "Murales Registrados":
  - Campo de búsqueda de texto libre que filtra por **Título, Cliente o Ubicación**.
  - Selector de **Estado** con opciones: Todos, Planificación, En Progreso, Completado.
  - **Contador** de resultados visibles (ej. "Mostrando 3 de 12 murales").
- **Filtrado en tiempo real en cliente** sobre los datos ya cargados por `cargarProyectos()`, sin cambios de backend ni nuevas peticiones por pulsación de tecla.
- **Mensaje de "sin resultados"** diferenciado del estado "no hay proyectos registrados aún".
- **Correcciones CSS responsive** para < 768px y verificación específica a 360px:
  - Navbar adaptable (logo y enlaces sin solaparse ni desbordar).
  - Contenedor CRUD apilado y con padding reducido.
  - Tabla con scroll horizontal limpio contenido en su wrapper (sin desbordar la página).
  - Calculadora de presupuestos y botones apilados sin cortes.
  - `hero` con tipografía fluida para evitar desbordes.

## Capabilities

### New Capabilities

- `ui/proyectos-filtros`: búsqueda, filtro por estado y contador de resultados sobre la tabla de murales en cliente.
- `ui/responsive-mobile`: comportamiento responsive y de accesibilidad de navbar, CRUD, tabla y calculadora en pantallas móviles.

> Nota de archivo: en `spec.md` ambos conjuntos de requisitos se documentan juntos por petición explícita del cambio. Al archivar podrán separarse en `openspec/specs/ui/proyectos-filtros/spec.md` y `openspec/specs/ui/responsive-mobile/spec.md`.

### Modified Capabilities

- Ninguna existente se modifica de forma incompatible. `ui/light-mode` debe seguir funcionando: todos los elementos nuevos usan variables CSS ya definidas para ambos temas.

## Scope

### In Scope

- `frontend/index.html`: barra de filtros accesible sobre la tabla de proyectos.
- `frontend/app.js`: estado en cliente de proyectos cargados, lógica de búsqueda/filtro/contador y mensaje de sin resultados.
- `frontend/styles.css`: estilos de la barra de filtros y correcciones responsive/accesibilidad en móvil.
- Verificación manual de no regresión en tema claro/oscuro, CRUD y calculadora.

### Out of Scope

- Cambios en backend, API REST, SQLite, Docker o Render.
- Paginación, ordenación por columnas o filtros que requieran consultas al servidor.
- Inclusión de "Cancelado" como opción del selector de filtro (ver justificación en `design.md`); los proyectos cancelados siguen visibles bajo "Todos".
- Rediseño completo de la marca, nuevas dependencias o frameworks.
- Reescribir el escapado/seguridad de la renderización existente (se documenta como riesgo heredado, no se corrige aquí).

## Impact

- **Frontend HTML**: nuevo bloque `.filtros-bar` entre el `<h3>` de la tabla de proyectos y `.table-wrapper`.
- **Frontend JS**: nuevos elementos del DOM, un arreglo en memoria `proyectosCargados`, funciones `aplicarFiltros()`, `actualizarVistaProyectos()` y `normalizarTexto()`; `renderTabla()` se mantiene compatible.
- **Frontend CSS**: nuevas reglas para `.filtros-bar`, `.filtros-contador` y refuerzo de media queries existentes; uso exclusivo de variables de tema.
- **Accesibilidad**: `label` asociados, `role="search"`, `aria-live="polite"` en el contador, foco visible y controles nativos.
- **Sin impacto** en backend, base de datos ni contratos de API. Sin nuevas dependencias.

## Acceptance Criteria

1. La tabla de proyectos muestra una barra con buscador, selector de estado y contador de resultados.
2. Escribir texto filtra en tiempo real por Título, Cliente o Ubicación, sin distinguir mayúsculas/minúsculas ni acentos.
3. Seleccionar un estado filtra por ese estado exacto; "Todos" muestra todos los estados, incluidos los proyectos "Cancelado" existentes.
4. El contador refleja el número de murales visibles frente al total cargado y se anuncia con `aria-live="polite"`.
5. Si no hay coincidencias, se muestra un mensaje de "sin resultados" distinto de "no hay proyectos registrados".
6. A 360px, 768px y escritorio no hay desbordamiento horizontal de la página, solapamientos ni elementos cortados en navbar, CRUD, tabla ni calculadora.
7. El tema claro y oscuro siguen funcionando correctamente en todos los componentes, incluida la barra de filtros.
8. Crear, editar y eliminar proyectos, así como calcular/enviar presupuestos, siguen funcionando; los filtros activos se preservan tras recargar datos.
9. `node --check frontend/app.js` finaliza sin errores.

---

*Este proposal define el "por qué" y el "qué". Los detalles técnicos concretos viven en `design.md`, los requisitos verificables en `spec.md` y la ejecución en `tasks.md`.*
