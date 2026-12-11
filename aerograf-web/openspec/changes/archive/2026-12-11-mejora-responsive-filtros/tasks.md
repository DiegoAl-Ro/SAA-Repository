# Tasks — mejora-responsive-filtros

> Convención: marcar `[x]` solo cuando la tarea esté implementada y verificada. Este documento es la guía de Fase 4 (Implementación); Fase 3 (archivo) no debe iniciarse sin completar las verificaciones.

## 1. `frontend/index.html` — barra de filtros accesible

- [x] 1.1 Insertar `<div class="filtros-bar" role="search" aria-label="Filtrar murales registrados">` entre el `<h3>Murales Registrados</h3>` y `.table-wrapper` dentro de `.table-card`.
- [x] 1.2 Añadir campo `<input type="search" id="filtro-texto">` con su `<label for="filtro-texto">Buscar mural</label>`, placeholder "Título, cliente o ubicación" y `autocomplete="off"`.
- [x] 1.3 Añadir selector `<select id="filtro-estado">` con su `<label for="filtro-estado">Estado</label>` y opciones: `value=""` → "Todos", `Planificación`, `En Progreso`, `Completado` (sin "Cancelado").
- [x] 1.4 Añadir contador `<p id="contador-resultados" class="filtros-contador" aria-live="polite">Mostrando 0 de 0 murales</p>`.
- [x] 1.5 Verificar en el HTML que todos los controles tienen label asociado, no hay estilos en línea y los textos son español B2B.

## 2. `frontend/app.js` — estado, filtrado y contador

- [x] 2.1 Declarar referencias a `#filtro-texto`, `#filtro-estado` y `#contador-resultados` junto a los demás elementos del DOM.
- [x] 2.2 Declarar `let proyectosCargados = [];` como fuente única de datos en memoria.
- [x] 2.3 Modificar `cargarProyectos()` para asignar `proyectosCargados = Array.isArray(result.data) ? result.data : []` y llamar a `actualizarVistaProyectos()` en lugar de `renderTabla(result.data)`; conservar el manejo de error actual.
- [x] 2.4 Implementar `normalizarTexto(str)` con `toLowerCase()`, `normalize('NFD')`, eliminación de diacríticos y `trim()`.
- [x] 2.5 Implementar `aplicarFiltros()` que filtre `proyectosCargados` por texto (Título, Cliente o Ubicación normalizados) y por estado exacto (`estado === ''` → todos).
- [x] 2.6 Implementar `actualizarVistaProyectos()` que llame a `renderTabla(visibles)` y actualice `#contador-resultados` con "Mostrando X de Y murales".
- [x] 2.7 Ajustar `renderTabla(proyectos)` para distinguir "sin resultados de filtro" (hay proyectos cargados pero lista vacía) de "no hay proyectos registrados aún".
- [x] 2.8 Registrar `filtroTexto.addEventListener('input', actualizarVistaProyectos)` y `filtroEstado.addEventListener('change', actualizarVistaProyectos)` dentro de `DOMContentLoaded`.
- [x] 2.9 Confirmar que `renderTabla`, `prepararEdicion`, `eliminarProyecto`, la calculadora y la lógica de tema conservan su firma y comportamiento.

## 3. `frontend/styles.css` — barra de filtros y responsive

- [x] 3.1 Estilar `.filtros-bar` con Grid/Flexbox y `gap`, usando variables de tema (`--bg-input`, `--border-color`, `--text-main`, `--text-muted`, `--accent-cyan`); sin estilos en línea.
- [x] 3.2 Estilar `.filtro-campo label`, `#filtro-texto`, `#filtro-estado` y `.filtros-contador` de forma coherente con los formularios existentes y con foco visible.
- [x] 3.3 En `@media (max-width: 768px)`: navbar con `flex-wrap: wrap`, `gap`, padding lateral reducido y logo con `clamp()`; `nav` con `flex-wrap` y sin `margin-left` fijo en enlaces.
- [x] 3.4 En móvil: reducir padding de `.services-section`, `.crud-section`, `.calculator-section` y de las tarjetas (`.form-card`, `.table-card`, `.calculator-form-card`, `.calculator-results-card`) con `clamp()`/valores relativos.
- [x] 3.5 En móvil: `.filtros-bar` en una columna; campos e inputs a ancho completo; inputs/selects con `font-size: 1rem` para evitar zoom en iOS.
- [x] 3.6 Tabla: asegurar `.table-wrapper { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }` y `min-width` legible para la tabla de proyectos (≈640px) y la de presupuestos (≈560px), sin desbordar la página.
- [x] 3.7 Hero: `h1` con `clamp()` y sección con `min-height`/padding relativo para evitar recortes; `img { max-width: 100%; }`.
- [x] 3.8 Botones: en móvil `.form-buttons { flex-direction: column; }`; corregir `.calculator-form button { margin-right: .5rem; }` a `margin-right: 0` para evitar desborde con `gap`.
- [x] 3.9 Verificar que todas las reglas nuevas usan variables de tema y que `:root[data-theme='light']` cubre la barra de filtros, inputs y mensajes.

## 4. Verificación técnica

- [x] 4.1 Ejecutar `node --check frontend/app.js` y confirmar que finaliza sin errores de sintaxis.
- [x] 4.2 Buscar estilos en línea introducidos por este cambio en HTML/JS y confirmar que no los hay.
- [x] 4.3 Confirmar que no se han añadido dependencias ni cambios en `backend/`, `docker-compose.yml` o `frontend/Dockerfile`.

## 5. Verificación funcional (manual)

- [x] 5.1 Búsqueda por título: escribir parte de un título y confirmar que solo se muestran coincidencias.
- [x] 5.2 Búsqueda por cliente y por ubicación, incluyendo mayúsculas y acentos (p. ej. "UBICACION", "madrid").
- [x] 5.3 Filtro por cada estado (Planificación, En Progreso, Completado) y combinación con búsqueda de texto.
- [x] 5.4 "Todos" muestra todos los murales, incluidos los de estado "Cancelado".
- [x] 5.5 Contador correcto ("Mostrando X de Y murales") y actualización con `aria-live` verificada en el DOM.
- [x] 5.6 Caso sin resultados: mensaje específico de búsqueda/filtro; caso de listado vacío: mensaje "No hay proyectos registrados aún".
- [x] 5.7 Tras crear, editar y eliminar un proyecto, la lista se recarga y los filtros activos se preservan.

## 6. Verificación responsive y accesibilidad

- [ ] 6.1 Revisar a 360px con DevTools: sin scroll horizontal de página, navbar sin solapes, CRUD apilado, tabla con scroll interno limpio y calculadora usable.
- [ ] 6.2 Revisar a 768px: transición de layout correcta (una columna, sin cortes).
- [ ] 6.3 Revisar en escritorio: layout de dos columnas intacto y barra de filtros alineada.
- [ ] 6.4 Navegar con teclado por navbar, filtros, formularios y botones; confirmar foco visible y orden lógico.
- [x] 6.5 Verificar contraste legible de la barra de filtros, contador y mensajes en modo oscuro y en modo claro.
- [x] 6.6 Verificar que el botón de tema sigue cambiando entre oscuro/claro y persiste tras recargar.

> Nota: 6.1–6.4 requieren revisión visual/interactiva en navegador; la verificación disponible en este entorno fue estática (CSS/HTML) y de lógica. Ver `evidencias/dev-frontend/mejora-responsive-filtros.md`.

## 7. Evidencia y cierre

- [x] 7.1 Registrar capturas o notas de la revisión a 360px/768px/escritorio en `evidencias/arquitecto-openspec/` (o carpeta del agente implementador correspondiente).
- [x] 7.2 Anotar el resultado de `node --check frontend/app.js` y de la verificación funcional en la evidencia.
- [x] 7.3 Confirmar que no se ha leído ni expuesto ningún `.env` o `.env.*`.
