# QA Auditoría — `convertir-presupuesto-proyecto`

- Fecha: 2026-12-12
- Auditor: `qa-auditor` (modelo opencode/big-pickle)
- Cambio: `openspec/changes/convertir-presupuesto-proyecto/`
- Alcance auditado: `backend/index.js`, `frontend/index.html`, `frontend/app.js`, `frontend/styles.css`, artefactos OpenSpec y skills (`api-validator`, `aerograff-brand`, `responsive-auditor`).

## Resultado general

**PASS CON OBSERVACIONES**

La implementación cumple los requisitos funcionales/contractuales principales del cambio (migración aditiva, endpoint atómico de conversión, validaciones, códigos HTTP, UI de conversión/autorrelleno, mensajes visibles, refresco de tablas). No se encontraron bloqueantes de seguridad SQL ni exposición de secretos. Quedan observaciones menores/no bloqueantes y verificaciones manuales de navegador pendientes (responsive real en 360px y flujo E2E en UI).

## Evidencia de comandos ejecutados

```bash
node --check backend/index.js
# salida: OK (exit 0)

node --check frontend/app.js
# salida: OK (exit 0)

openspec validate convertir-presupuesto-proyecto --strict
# salida: Change 'convertir-presupuesto-proyecto' is valid

# Búsquedas estáticas de seguridad/patrones
grep -nE "dotenv|process\.env|\.env" backend/index.js frontend/app.js frontend/index.html frontend/styles.css
# resultado: solo backend/index.js:7 usa process.env.PORT || 3000 (permitido). No hay lectura de .env.

grep -n 'style="' frontend/index.html frontend/app.js
# resultado: solo strings de estado vacío en app.js (líneas 104, 113, 661), patrón preexistente; no se añadieron estilos inline en HTML.

grep -n "innerHTML" frontend/app.js
# resultado: 104,110,113,119,484,491,498,518,658,661,669 (render de tablas/resultados/mensajes de error de cálculo y estados vacíos).

grep -n "INSERT INTO\|UPDATE .* SET\|VALUES" backend/index.js
# resultado: consultas parametrizadas con placeholders ? en líneas 209-210, 318-319, 412-413, 427.
```

## Hallazgos

### 1) OpenSpec / Spec — **PASS**

- **Migración aditiva/idempotente**: `CREATE TABLE IF NOT EXISTS presupuestos` incluye `estado TEXT NOT NULL DEFAULT 'Pendiente' CHECK (...)` (`backend/index.js:44-56`). Migración por `PRAGMA table_info(presupuestos)` + `ALTER TABLE ... ADD COLUMN ...` solo si falta (`63-85`). Idempotente por comprobación previa.
- **Exposición de `estado`**: `GET /api/presupuestos` devuelve `SELECT *` (`259-267`), incluye `estado`. `POST /api/presupuestos` inserta `estado='Pendiente'` y responde `201` con `estado` (`271-347`).
- **Endpoint conversión**: `POST /api/presupuestos/:id/convertir` implementado (`349-489`).
- **Validaciones**: ID entero positivo (`100-108`, `351-354`); body opcional y `titulo`/`ubicacion` no vacíos si se envían (`133-159`, `356-359`); 404 si no existe (`392-397`); 409 si ya aceptado (`399-404` y también por `UPDATE` condicional con `changes!==1`, `438-443`).
- **Atomicidad**: `db.serialize()` + `BEGIN IMMEDIATE` (`378-384`), `ROLLBACK` en errores/rutas de conflicto/no encontrado (`386-476`), `COMMIT` solo al final (`464-487`). Guarda `respuestaEnviada` para evitar doble respuesta (`361-368`).
- **Regla de negocio**: crea proyecto en `Planificación`, cliente/coste desde presupuesto, título sugerido por tipo, ubicación por defecto `Por definir` (`92-98`, `161-168`, `406-417`). Respuesta `201` con `{ message, data: { proyecto, presupuesto } }` (`479-486`).
- **UI**: botón `Convertir en Proyecto` + acción secundaria `Autorrellenar formulario` en `#resultados` (`frontend/index.html:173-180`), visibles tras cálculo válido (`frontend/app.js:517-544`). Conversión directa guarda presupuesto si falta (`589-599`, `145-176`) y usa `id` de `dataset.presupuestoId` (`51-58`, `531-537`, `590`). Autorrelleno completa campos, limpia `#proyecto-id`, estado `Planificación`, scroll y foco (`196-223`). Envío asistido usa endpoint de conversión y no `POST /api/proyectos` (`241-289`). Mensajes visibles en español (`437-448`, `366-389`, varios flujos). Refresco de tablas tras éxito/conflicto (`165-175`, `263-274`). Deshabilita botón en éxito/conflicto (`132-143`, `166`, `173`).

### 2) api-validator — **PASS CON OBSERVACIÓN MENOR**

- **SQL parametrizado**: todas las consultas con datos de usuario usan placeholders `?` (`backend/index.js:209-217`, `237-250`, `259-267`, `318-345`, `386`, `412-435`, `445-456`). No hay concatenación de input en SQL.
- **Validación antes de BD**: IDs y campos validados antes de consultas de escritura/lectura sensibles (`351-359`, `184-207`, `223-257`, `271-316`).
- **Códigos/mensajes**: usa 200/201/400/404/409/500 con mensajes JSON en español.
- **Errores internos**: no expone mensaje SQLite al cliente; respuesta 500 genérica (`364-376`, `489`). 
- **Observación menor (bajo)**: se registra `console.error` con `err.message` en servidor (`365-367`, y otros logs de arranque). No se expone al cliente, por lo que cumple la spec; mantenerlo solo como log interno.

### 3) aerograff-brand — **PASS**

- Usa variables CSS existentes (`frontend/styles.css:355-448`, etc.) y paleta/estética coherente oscuro/neón.
- Sin estilos inline nuevos en HTML; los únicos `style="..."` detectados son strings JS de estados vacíos preexistentes (`frontend/app.js:104,113,661`).
- HTML semántico/accesible en controles nuevos: `button type="button"`, labels asociados existentes, regiones de mensajes (`frontend/index.html:151-181`).
- Tono B2B en español consistente.

### 4) responsive-auditor — **PASS (estático) CON OBSERVACIÓN**

- Layout con Flexbox/Grid y unidades relativas (`frontend/styles.css` usa grid/flex/rem/%/clamp no requerido pero hay rem/%). Contenedor de acciones con `flex-wrap`, `gap`, `min-width:0` (`414-431`); en móvil `flex-direction: column` y ancho 100% (`603-623`).
- Foco visible definido para botones nuevos/existentes (`440-449`).
- Mensajes con `role="status"/"role="alert"` y `aria-live` (`frontend/index.html:174,180`; JS ajusta role en `frontend/app.js:387-389`, `446-448`).
- **Observación (medio, verificación manual pendiente)**: no se ejecutó prueba visual real en navegador a 360/768px dentro de este entorno. La revisión estática no muestra desbordes obvios, pero falta confirmación visual/manual (tarea 3.4).

### 5) AGENTS.md / Seguridad de repo — **PASS**

- JS vanilla, sin dependencias nuevas.
- No se leyó ni expuso `.env`/`.env.*`. Solo uso permitido de `process.env.PORT`.
- Sin secretos en código.

## Cumplimiento por requisito de spec (resumen)

- Migración aditiva estado Pendiente/Aceptado: **Cumple**.
- Exponer `estado` en GET/POST presupuestos: **Cumple**.
- Endpoint `POST /api/presupuestos/:id/convertir` atómico: **Cumple**.
- Validaciones 400/404/409: **Cumple**.
- Respuestas JSON en español + códigos HTTP: **Cumple**.
- UI conversión directa + autorrelleno: **Cumple**.
- Mensajes visibles + refresco tablas: **Cumple**.
- Sin duplicados por flujo normal: **Cumple** (ID guardado en dataset + endpoint idempotente/conflicto). Riesgo residual de carrera UI mitigado en backend.
- Responsive/accesibilidad: **Cumple por revisión estática**; falta prueba visual manual.

## Hallazgos detallados (severidad)

### [MEDIO] Posible conversión de presupuesto antiguo desde formulario autorrellenado tras recalcular
- **Archivo/líneas:** `frontend/app.js:196-223` (autorrelleno marca origen), `frontend/app.js:504-544` (calcular limpia `dataset.presupuestoId` pero no limpia origen del formulario), `frontend/app.js:324-339` / `398-405`.
- **Evidencia:** al recalcular, `calcularPresupuesto()` ejecuta `delete calculatorForm.dataset.presupuestoId` y `limpiarEstadoConversion()`; no llama `limpiarOrigenPresupuestoFormulario()`. Si el usuario autorrellenó antes, `proyectoForm.dataset.origenPresupuestoId`/`origenPresupuestoPendiente` puede quedar activo.
- **Impacto:** el usuario podría enviar el formulario pensando en el nuevo cálculo y convertir el presupuesto anterior (o uno recién guardado según el estado), generando una conversión inesperada. No rompe atomicidad ni crea doble proyecto para el mismo presupuesto, pero sí puede causar asociación equivocada a nivel UX.
- **Recomendación mínima:** al recalcular/resetear calculadora para un nuevo cálculo, limpiar las marcas de origen del formulario o invalidar el modo "desde presupuesto" con mensaje visible.

### [BAJO] Renderizado de tablas con `innerHTML` y escape parcial
- **Archivo/líneas:** `frontend/app.js:119-131`, `669-678` (también 104/113/661 para estados vacíos).
- **Evidencia:** se usa `innerHTML` con interpolación de datos; `renderTabla()` escapa comillas para atributos `onclick` pero no escapa HTML. Los nuevos mensajes sí usan `textContent` (cumple el requisito de "nuevos mensajes").
- **Impacto:** riesgo XSS preexistente/patrón heredado si llegan datos maliciosos a la BD. El campo `estado` está controlado por backend; `cliente/titulo/ubicacion` siguen el patrón existente.
- **Recomendación:** fuera del alcance mínimo de este cambio, pero conviene migrar renderizado de celdas a creación de nodos + `textContent` en una iteración posterior.

### [BAJO] Evidencia E2E/manual incompleta en este entorno
- **Archivo/tareas:** `tasks.md` sección 3.2-3.4.
- **Evidencia:** se ejecutaron checks estáticos y `openspec validate`; no se levantó servidor ni se hizo prueba manual de navegador.
- **Impacto:** no bloquea la validez estática del contrato/código, pero falta evidencia runtime/manual solicitada por la sección 3.

## Estado recomendado para `tasks.md`

### Marcar como completadas (con evidencia estática/código)
- [x] **1.7** — La transacción está implementada: `BEGIN IMMEDIATE`/`ROLLBACK`/`COMMIT`, bandera de respuesta única y `UPDATE ... WHERE id = ? AND (estado IS NULL OR estado <> 'Aceptado')` con control de `changes` (`backend/index.js:361-487`).
- [x] **2.7** — Manejo de 201/409/otros errores/red implementado con mensajes visibles en español y DOM seguro (`textContent`), deshabilita en éxito/conflicto y rehabilita en error (`frontend/app.js:132-194`, `241-289`, `437-448`, `366-389`).
- [x] **2.8** — Refresco de `cargarProyectos()` y `cargarPresupuestos()` tras éxito/conflicto y limpieza de marcas de origen en `resetFormulario()` (`frontend/app.js:165-175`, `263-274`, `324-331`, `334-339`).
- [x] **3.1** — `node --check backend/index.js` y `node --check frontend/app.js` OK.
- [x] **3.5** — `openspec validate convertir-presupuesto-proyecto --strict` válido.

### Mantener pendientes (faltan evidencias runtime/manuales)
- [ ] **3.2** — Falta matriz `curl` ejecutada contra servidor en ejecución con respuestas capturadas.
- [ ] **3.3** — Falta verificación manual en navegador (flujo directo/autorrelleno/guardado asistido) con captura/nota.
- [ ] **3.4** — Falta auditoría visual/manual responsive+accesibilidad (360/768/escritorio) con evidencia.

### Ajuste recomendado (no bloqueante)
- Considerar una tarea de corrección menor para el hallazgo **[MEDIO]** (limpiar origen de formulario al recalcular) antes del archivo definitivo, o registrarlo como riesgo aceptado.

## Bloqueos / riesgos remanentes

- **Sin bloqueantes de código detectados** en la revisión estática.
- Riesgo UX medio: origen de formulario puede quedar obsoleto tras recalcular (ver hallazgo).
- Riesgo bajo preexistente: render de tablas con `innerHTML`.
- Falta evidencia runtime/manual (3.2-3.4) para cierre QA completo.

## Recomendación para Fase 5 (archivo)

**Corregir antes de archivar (menor) / o archivar con observación explícita.**

- Si se busca cierre estricto de QA: ejecutar 3.2-3.4 y aplicar corrección menor del origen del formulario al recalcular; luego actualizar `tasks.md` y archivar.
- Si se acepta cierre pragmático: puede archivarse con observaciones, dejando constancia del riesgo UX y de la evidencia manual pendiente.

## Nota de seguridad

No se leyó ni se expuso ningún archivo `.env` ni `.env.*` durante esta auditoría.
