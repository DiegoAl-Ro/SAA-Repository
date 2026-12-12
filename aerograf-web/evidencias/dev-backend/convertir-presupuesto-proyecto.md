# Evidencia backend - convertir-presupuesto-proyecto

## Alcance aplicado
- Archivo modificado: `backend/index.js` (único archivo de código tocado).
- Skill aplicada: `api-validator` (consultas parametrizadas con `?`, validación de entrada, respuestas JSON en español con códigos HTTP adecuados).
- No se tocó `frontend/`, `openspec/**` ni `tasks.md`. No se instalaron dependencias.

## Cambios implementados
1. **Migración aditiva/idempotente de `presupuestos.estado`**
   - `CREATE TABLE IF NOT EXISTS presupuestos` incluye `estado TEXT NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente','Aceptado'))` para bases nuevas.
   - En arranque, dentro de `db.serialize()`, se ejecuta `PRAGMA table_info(presupuestos)` y solo si falta `estado` se ejecuta `ALTER TABLE presupuestos ADD COLUMN estado TEXT NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente','Aceptado'))`.
   - Idempotente: en reinicios no vuelve a alterar la tabla.

2. **Presupuestos exponen estado**
   - `POST /api/presupuestos` persiste y responde `estado: 'Pendiente'` (campos existentes mantenidos).
   - `GET /api/presupuestos` devuelve `estado` al usar `SELECT *` sobre la tabla migrada.

3. **Nuevo endpoint `POST /api/presupuestos/:id/convertir`**
   - Valida `id` entero positivo: `400 {"error":"El ID del presupuesto debe ser un número entero positivo."}`.
   - Body opcional `{titulo?, ubicacion?}`: si se envían, deben ser string no vacío tras `trim`; si no, `400 {"error":"El título y la ubicación, si se envían, deben ser textos no vacíos."}`.
   - `404 {"error":"Presupuesto no encontrado."}` si no existe.
   - `409 {"error":"El presupuesto ya fue convertido en proyecto (estado Aceptado)."}` si ya estaba Aceptado.
   - Crea proyecto con `estado='Planificación'`, `cliente` y `presupuesto` (= `coste_total`) del presupuesto.
   - Título por defecto: `Mural <tipo legible> - <cliente>` (mapeo: `estandar→Estándar`, `complejo→Complejo`, `ultra→Ultra Complexo`, otro→valor tal cual). Ubicación por defecto: `Por definir`.
   - Marca presupuesto con `UPDATE presupuestos SET estado = 'Aceptado' WHERE id = ? AND (estado IS NULL OR estado <> 'Aceptado')`.
   - Transacción real: `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`; una sola respuesta HTTP; rollback ante fallo antes de commit.
   - `201 {"message":"Presupuesto convertido en proyecto con éxito","data":{"proyecto":...,"presupuesto":...}}`.
   - `500` genérico: `{"error":"No se pudo completar la conversión del presupuesto."}` (log interno por `console.error`, sin exponer SQLite).
   - Todas las consultas usan parámetros `?`.

4. **Helpers añadidos**
   - `validarIdPresupuesto(id)`
   - `validarCamposOpcionalesConversion(body)`
   - `generarTituloProyecto(presupuesto)`
   - `TIPOS_MURAL_LEGIBLES` para el mapeo solicitado.

## Verificación (sobre copia temporal, sin tocar la BD del repo)

### Preparación
- Copia temporal: `rm -rf /tmp/aerograff-test && mkdir -p /tmp/aerograff-test/backend && cp backend/index.js backend/package.json backend/package-lock.json backend/aerograff.db /tmp/aerograff-test/backend/`
- Dependencias en copia temporal: `cd /tmp/aerograff-test/backend && npm ci --omit=dev --no-audit --no-fund` (ok).
- Sintaxis: `node --check backend/index.js` (sin salida = OK).

### Arranque + migración idempotente
- Arranque 1 (copia temporal, `PORT=3100`): log mostró tablas verificadas y servidor escuchando.
- Comprobación esquema tras arranque:
  - `PRAGMA table_info(presupuestos)` incluye `estado` (`NOT NULL`, default `'Pendiente'`, pk no) — columna presente.
  - `GET /api/presupuestos` -> `HTTP 200`, presupuestos existentes devueltos con `estado: "Pendiente"`.
- Reinicio (arranque 2) sobre la misma copia: sin error de columna duplicada; log normal. `PRAGMA table_info(presupuestos)` muestra una única columna `estado`. Conteo por estado: `Aceptado=2, Pendiente=3` (coherente tras pruebas).

### Matriz curl (contra copia temporal en :3100)
- `POST /api/presupuestos` (válido) -> `HTTP 201`
  - `{"message":"Presupuesto creado con éxito","data":{"id":4,...,"coste_total":18500,"estado":"Pendiente"}}`
- `POST /api/presupuestos/abc/convertir` -> `HTTP 400`
  - `{"error":"El ID del presupuesto debe ser un número entero positivo."}`
- `POST /api/presupuestos/4/convertir` body `{"titulo":"   "}` -> `HTTP 400`
  - `{"error":"El título y la ubicación, si se envían, deben ser textos no vacíos."}`
- `POST /api/presupuestos/999999/convertir` -> `HTTP 404`
  - `{"error":"Presupuesto no encontrado."}`
- `POST /api/presupuestos/4/convertir` (válido, body vacío) -> `HTTP 201`
  - `{"message":"Presupuesto convertido en proyecto con éxito","data":{"proyecto":{"id":3,"titulo":"Mural Estándar - Cliente Prueba","cliente":"Cliente Prueba","ubicacion":"Por definir","estado":"Planificación","presupuesto":18500,...},"presupuesto":{"id":4,...,"estado":"Aceptado"}}}`
- Repetición `POST /api/presupuestos/4/convertir` -> `HTTP 409`
  - `{"error":"El presupuesto ya fue convertido en proyecto (estado Aceptado)."}`

Casos extra (compatibilidad/contrato):
- `POST /api/presupuestos` (cliente custom, tipo complejo) -> `HTTP 201` con `estado":"Pendiente"` (id 5).
- `POST /api/presupuestos/5/convertir` body `{"titulo":"Mural Gran Vía","ubicacion":"Madrid, España"}` -> `HTTP 201`, proyecto con título/ubicación personalizados, estado Planificación, presupuesto 9000; presupuesto en Aceptado.
- `POST /api/presupuestos/5/convertir` body `{"ubicacion":123}` -> `HTTP 400` (validación de tipo).

## Riesgos / pendientes
- No se ejecutó prueba de concurrencia real de dos requests simultáneos (la protección existe por `BEGIN IMMEDIATE` + `UPDATE ... WHERE estado <> 'Aceptado'` + rollback/409), pero no se automatizó un race test.
- La conversión asume que `coste_total` del presupuesto es numérico válido (datos existentes); se pasa como parámetro sin recalcular.
- No se añadieron tests automatizados (no hay harness en el proyecto); verificación manual con curl sobre copia temporal.
- `tasks.md` no fue modificado (según instrucción).
