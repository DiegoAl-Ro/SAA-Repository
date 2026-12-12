# Evidencia: arquitecto OpenSpec — `convertir-presupuesto-proyecto`

- **Fecha:** 2026-12-11
- **Fase:** 1 (Exploración) y 2 (Propuesta) + artefactos de diseño/especificación/tareas.
- **Alcance respetado:** no se modificó `backend/index.js` ni `frontend/*`; no se implementó código de producto; no se leyó ni imprimió ningún archivo `.env` o `.env.*`.

## Exploración realizada

Archivos revisados:

- `AGENTS.md` (raíz del repo): flujo OpenSpec obligatorio, convenciones de frontend/backend, prohibición de `.env`, uso de SQL parametrizada y códigos HTTP.
- `backend/index.js`: Express + `sqlite3`; tablas `proyectos` y `presupuestos`; CRUD de proyectos; `GET`/`POST` de presupuestos; helpers `validarIdProyecto`, `validarDatosProyecto` y `normalizarProyecto`.
- `frontend/index.html`: formulario `#proyecto-form` (`#titulo`, `#cliente`, `#ubicacion`, `#estado`, `#presupuesto`), calculadora `#calculator-form` (`#cliente-calc`, `#superficie-calc`, `#altura-calc`, `#tipo-mural-calc`), botones `#btn-calcular`/`#btn-enviar`, bloque `#resultados`, tablas de proyectos y presupuestos.
- `frontend/app.js`: cálculo del presupuesto, guardado en `dataset`, `POST /api/presupuestos`, render de tablas, tema claro/oscuro y manejo actual de errores con `alert`/`console`.
- `openspec/config.yaml`: `schema: spec-driven`.
- `openspec/changes/archive/2026-11-26-add-light-mode/`: formato de `proposal.md`, `design.md`, `tasks.md`, `.openspec.yaml` y delta spec en `specs/ui/light-mode/spec.md`.
- `openspec/specs/ui/light-mode/spec.md`: spec consolidada existente.
- Skills `.opencode/skills/aerograff-brand`, `api-validator` y `responsive-auditor`.
- `frontend/styles.css` (variables y clases existentes) para validar coherencia de marca y responsive.

Hallazgo clave confirmado: la tabla `presupuestos` no tiene columna `estado`; `proyectos.ubicacion` es `NOT NULL`; el frontend no conserva el `id` del presupuesto recién creado. Estos puntos motivan la migración aditiva, la ubicación por defecto `Por definir` y el uso de `dataset.presupuestoId`.

## Decisiones registradas

1. **Migración aditiva e idempotente:** `PRAGMA table_info(presupuestos)` + `ALTER TABLE ... ADD COLUMN estado TEXT NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente','Aceptado'))`; también se actualiza el `CREATE TABLE` para bases nuevas. Los registros existentes quedan en `Pendiente`.
2. **Endpoint atómico:** `POST /api/presupuestos/:id/convertir` con `BEGIN IMMEDIATE`/`COMMIT`/`ROLLBACK`, creación de proyecto en `Planificación`, actualización condicional a `Aceptado` y respuesta `201` con `{ data: { proyecto, presupuesto } }`.
3. **Validación y errores:** `400` para ID/campos inválidos, `404` para inexistente, `409` para ya aceptado, `500` genérico para fallos internos; mensajes en español y SQL parametrizada.
4. **Id del presupuesto en frontend:** se guarda `data.data.id` de `POST /api/presupuestos` en `calculatorForm.dataset.presupuestoId`; si no existe, la conversión directa guarda primero el presupuesto.
5. **Dos acciones en resultados:** botón primario **Convertir en Proyecto** (conversión directa) y secundario **Autorrellenar formulario** (revisión/edición). El guardado del formulario autorrellenado se enruta al endpoint de conversión para evitar duplicados.
6. **Mensajes y seguridad:** mensajes visibles en regiones `aria-live`/`role="status"`/`role="alert"`; nuevos nodos con `textContent`/DOM para evitar XSS.
7. **Marca y responsive:** clases nuevas con variables CSS existentes, sin estilos en línea nuevos, foco visible y sin desbordes a 360 px.

## Archivos creados

- `openspec/changes/convertir-presupuesto-proyecto/proposal.md`
- `openspec/changes/convertir-presupuesto-proyecto/design.md`
- `openspec/changes/convertir-presupuesto-proyecto/spec.md` (especificación consolidada del cambio)
- `openspec/changes/convertir-presupuesto-proyecto/specs/presupuestos/convertir-proyecto/spec.md`
- `openspec/changes/convertir-presupuesto-proyecto/specs/ui/convertir-presupuesto-proyecto/spec.md`
- `openspec/changes/convertir-presupuesto-proyecto/tasks.md`
- `openspec/changes/convertir-presupuesto-proyecto/.openspec.yaml`
- `evidencias/arquitecto-openspec/convertir-presupuesto-proyecto.md` (este archivo)

## Contrato HTTP resumido

- **Método y ruta:** `POST /api/presupuestos/:id/convertir`
- **Body opcional:** `{ "titulo"?: string, "ubicacion"?: string }`
- **Éxito `201`:** `{ message: "Presupuesto convertido en proyecto con éxito", data: { proyecto, presupuesto } }`
- **Errores:** `400` ID/campos inválidos, `404` presupuesto inexistente, `409` ya aceptado, `500` fallo interno.

## Riesgos y bloqueos

- **Concurrencia/doble clic:** mitigado con transacción `BEGIN IMMEDIATE`, `UPDATE` condicional y `409`; debe verificarse con pruebas de doble solicitud.
- **Complejidad de callbacks de `node-sqlite3`:** requiere una única respuesta HTTP y `ROLLBACK` solo antes de `COMMIT`; es el principal riesgo de implementación.
- **Migración sobre volumen persistente de Render:** respaldar `backend/aerograff.db` antes de desplegar y verificar `PRAGMA table_info(presupuestos)` en el entorno real.
- **Versión de SQLite del contenedor:** confirmar soporte de `ALTER TABLE ADD COLUMN` con `CHECK` y `DEFAULT`.
- **Presupuestos históricos:** la conversión directa desde resultados solo aplica al presupuesto recién calculado; convertir presupuestos históricos por fila queda fuera de alcance.
- **Sin bloqueos de fase:** no se detectan dependencias externas ni necesidad de leer secretos. La implementación queda pendiente de las tareas de `tasks.md`.

## Próximos pasos sugeridos

1. Validar artefactos con `openspec validate convertir-presupuesto-proyecto --strict` cuando el CLI esté disponible.
2. Implementar en el orden de `tasks.md` (backend primero, frontend después).
3. Registrar pruebas `curl`, `node --check` y auditoría responsive/accesibilidad en `evidencias/dev-backend/`, `evidencias/dev-frontend/` y `evidencias/qa-auditor/`.
