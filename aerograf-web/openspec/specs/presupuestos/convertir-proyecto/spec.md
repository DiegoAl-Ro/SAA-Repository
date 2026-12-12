# Spec Delta: presupuestos/convertir-proyecto

## Purpose

Define el contrato HTTP y la migración de datos necesarios para convertir un presupuesto en un proyecto de mural de forma atómica, trazable e idempotente.

## ADDED Requirements

### Requirement: Migración segura de la columna estado
El backend DEBE (SHALL) añadir `estado` a `presupuestos` solo cuando no exista, usando `PRAGMA table_info(presupuestos)`, con `TEXT NOT NULL DEFAULT 'Pendiente'` y `CHECK (estado IN ('Pendiente', 'Aceptado'))`. La migración DEBE preservar todas las filas y columnas existentes y DEBE ser idempotente.

#### Scenario: Primera ejecución sobre base existente
- **WHEN** el servidor arranca y la tabla `presupuestos` no tiene la columna `estado`
- **THEN** se ejecuta un `ALTER TABLE ... ADD COLUMN estado TEXT NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'Aceptado'))`
- **AND** todos los registros existentes quedan con `estado = 'Pendiente'`
- **AND** el resto de columnas y datos permanece intacto.

#### Scenario: Reinicio idempotente
- **WHEN** el servidor vuelve a arrancar con la columna `estado` ya presente
- **THEN** no se ejecuta ningún `ALTER TABLE`
- **AND** no se produce un error por columna duplicada.

#### Scenario: Creación de base nueva
- **WHEN** se crea la tabla `presupuestos` desde cero
- **THEN** la definición incluye `estado TEXT NOT NULL DEFAULT 'Pendiente'` con el `CHECK` de valores permitidos.

### Requirement: Estado visible en la API de presupuestos
`GET /api/presupuestos` DEBE (SHALL) devolver el campo `estado` en cada registro. `POST /api/presupuestos` DEBE persistir `estado = 'Pendiente'` y DEBE incluirlo en la respuesta `201`.

#### Scenario: Listado con estado
- **WHEN** se ejecuta `GET /api/presupuestos`
- **THEN** la respuesta `200` contiene `{ data: [...] }`
- **AND** cada presupuesto incluye los campos previos más `estado`.

#### Scenario: Alta de presupuesto
- **WHEN** se ejecuta `POST /api/presupuestos` con datos válidos
- **THEN** la respuesta `201` incluye `data.estado = "Pendiente"`
- **AND** el registro persistido tiene `estado = 'Pendiente'`.

### Requirement: Conversión atómica de presupuesto a proyecto
El backend DEBE (SHALL) exponer `POST /api/presupuestos/:id/convertir`. La operación DEBE ejecutarse en una transacción `BEGIN IMMEDIATE`/`COMMIT`/`ROLLBACK`, DEBE crear un proyecto en `Planificación` con `cliente` y `presupuesto` tomados del presupuesto, DEBE marcar el presupuesto como `Aceptado` y DEBE devolver `201` con ambos registros actualizados.

#### Scenario: Conversión con valores por defecto
- **WHEN** se solicita convertir un presupuesto `Pendiente` sin enviar título ni ubicación
- **THEN** el proyecto se crea con `estado = "Planificación"`, el cliente y `coste_total` del presupuesto, título `Mural <tipo legible> - <cliente>` y ubicación `Por definir`
- **AND** el presupuesto pasa a `estado = "Aceptado"`
- **AND** la respuesta `201` contiene `{ message: "Presupuesto convertido en proyecto con éxito", data: { proyecto, presupuesto } }`.

#### Scenario: Conversión con datos personalizados
- **WHEN** se envía `{ "titulo": "Mural Gran Vía", "ubicacion": "Madrid, España" }`
- **THEN** el proyecto usa esos valores tras `trim`
- **AND** el resto de campos proviene del presupuesto.

#### Scenario: Rollback ante fallo
- **WHEN** falla la inserción del proyecto o la actualización del presupuesto
- **THEN** se ejecuta `ROLLBACK`
- **AND** no queda proyecto creado ni presupuesto aceptado
- **AND** se responde `500` con `{ error: "No se pudo completar la conversión del presupuesto." }`.

### Requirement: Validación del identificador y del cuerpo
El endpoint DEBE (SHALL) responder `400` si `id` no es un entero positivo o si `titulo`/`ubicacion` se envían con valores que no sean cadenas no vacías. DEBE responder `404` si el presupuesto no existe.

#### Scenario: ID inválido
- **WHEN** se llama con `abc`, `0`, `-1` o un decimal
- **THEN** se responde `400` con `{ error: "El ID del presupuesto debe ser un número entero positivo." }`
- **AND** no se escribe en la base de datos.

#### Scenario: Campo opcional inválido
- **WHEN** se envía `titulo` vacío o un `ubicacion` que no es cadena
- **THEN** se responde `400` con `{ error: "El título y la ubicación, si se envían, deben ser textos no vacíos." }`
- **AND** no se modifica ningún registro.

#### Scenario: Presupuesto inexistente
- **WHEN** el `id` es válido pero no existe en `presupuestos`
- **THEN** se responde `404` con `{ error: "Presupuesto no encontrado." }`.

### Requirement: Conflicto de conversión duplicada
El endpoint DEBE (SHALL) responder `409` si el presupuesto ya está `Aceptado` o si una actualización condicional no afecta a ninguna fila, sin crear un proyecto adicional.

#### Scenario: Segundo intento de conversión
- **WHEN** se repite la conversión de un presupuesto ya `Aceptado`
- **THEN** se responde `409` con `{ error: "El presupuesto ya fue convertido en proyecto (estado Aceptado)." }`
- **AND** no se crea otro proyecto
- **AND** el presupuesto permanece en `Aceptado`.

#### Scenario: Carrera entre dos solicitudes
- **WHEN** dos solicitudes convierten el mismo presupuesto de forma concurrente
- **THEN** solo una obtiene `201`
- **AND** la otra obtiene `409` o un `500` sin estados parciales
- **AND** existe como máximo un proyecto asociado a esa conversión.

### Requirement: Consultas parametrizadas y errores seguros
Todas las consultas del endpoint y de la migración DEBEN (SHALL) usar placeholders `?` para valores. El backend NO DEBE concatenar entrada del usuario en SQL, NO DEBE leer ni exponer archivos `.env` ni secretos y DEBE devolver mensajes en español sin detalles internos de SQLite.

#### Scenario: Entrada maliciosa en el ID
- **WHEN** se envía un `id` con caracteres de inyección SQL
- **THEN** la validación responde `400`
- **AND** no se ejecuta SQL construido por concatenación.

#### Scenario: Error interno
- **WHEN** ocurre un error inesperado de base de datos
- **THEN** se responde `500` con un mensaje genérico en español
- **AND** no se expone el mensaje interno de SQLite ni rutas del servidor.
