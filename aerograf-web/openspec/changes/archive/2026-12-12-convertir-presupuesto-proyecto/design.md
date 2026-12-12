# Diseño técnico: convertir presupuesto en proyecto

## Context

El backend es un servidor Express con `sqlite3` sobre un archivo persistente (`backend/aerograff.db`). Las tablas relevantes son:

- `proyectos`: `id`, `titulo`, `cliente`, `ubicacion` (`NOT NULL`), `estado` con `CHECK` para `Planificación|En Progreso|Completado|Cancelado`, `presupuesto` (`NOT NULL`), `creado_en`.
- `presupuestos`: `id`, `cliente`, `superficie_m2`, `altura_m`, `tipo_mural`, `fecha_estimada`, `coste_total`. **No tiene `estado`.**

El frontend es HTML/CSS/JavaScript vanilla. La calculadora (`#calculator-form`) guarda en su `dataset` los valores `costeTotal`, `superficie`, `altura`, `tipoMural` y `cliente`, y persiste el presupuesto con `POST /api/presupuestos`. El formulario de proyecto (`#proyecto-form`) crea o actualiza proyectos con `POST`/`PUT /api/proyectos`.

La conversión debe crear un proyecto y aceptar el presupuesto sin dejar estados parciales. Como `proyectos.ubicacion` es `NOT NULL`, la conversión necesita un valor por defecto cuando el cliente no envía ubicación.

## Goals / Non-Goals

**Goals:**

- Añadir `estado` a `presupuestos` de forma aditiva, segura e idempotente, con `Pendiente` por defecto y `Aceptado` tras convertir.
- Implementar `POST /api/presupuestos/:id/convertir` con validación, transacción atómica, respuesta `201`, conflicto `409` y errores `400/404/500` claros.
- Exponer `estado` en las respuestas de presupuestos sin romper el contrato existente.
- Ofrecer una conversión directa desde los resultados de la calculadora y un autorrelleno asistido del formulario de proyecto, ambos coherentes y sin duplicados.
- Mostrar éxito y errores en la interfaz, refrescar las tablas y mantener accesibilidad y responsive a 360 px.

**Non-Goals:**

- No se modifica el cálculo de precios ni la fórmula del presupuesto.
- No se añade autenticación, autorización ni multiusuario.
- No se implementa edición/borrado de presupuestos ni conversión masiva.
- No se añade un botón de conversión por fila de la tabla histórica de presupuestos.
- No se modifican Docker, Nginx, `docker-compose.yml` ni variables de entorno.
- No se leen ni escriben archivos `.env` o `.env.*`.

## Decisiones

### 1. Migración aditiva de `presupuestos.estado`

**Decisión:** Al arrancar el backend, después de `CREATE TABLE IF NOT EXISTS presupuestos`, consultar `PRAGMA table_info(presupuestos)`. Si no existe la columna `estado`, ejecutar:

```sql
ALTER TABLE presupuestos
ADD COLUMN estado TEXT NOT NULL DEFAULT 'Pendiente'
CHECK (estado IN ('Pendiente', 'Aceptado'));
```

Además, actualizar la definición de `CREATE TABLE IF NOT EXISTS presupuestos` para que las bases nuevas nazcan con la columna. La migración se ejecuta dentro del bloque `db.serialize()` existente y es idempotente: en reinicios posteriores el `PRAGMA` detecta la columna y no vuelve a alterar la tabla.

**Rationale:** `ALTER TABLE ... ADD COLUMN` con `NOT NULL DEFAULT` rellena las filas existentes con `Pendiente` sin reescribir la tabla y sin pérdida de datos. `PRAGMA table_info` evita errores por columna duplicada. El `CHECK` mantiene la coherencia del dominio.

**Alternativas consideradas:**

- *Crear una tabla nueva y copiar datos:* más costoso, propenso a errores y requiere gestionar índices/claves; innecesario para una columna aditiva.
- *Guardar el estado en una tabla auxiliar:* añade complejidad de joins y no aporta ventaja para dos valores.
- *No migrar y aceptar presupuestos sin estado:* impide la idempotencia y el `409`, y deja la conversión sin trazabilidad.

**Compatibilidad:** `GET /api/presupuestos` seguirá devolviendo todas las columnas; `estado` aparece como campo adicional. `POST /api/presupuestos` incluirá `estado: 'Pendiente'` en su respuesta. Los consumidores que ignoran campos desconocidos no se rompen.

### 2. Contrato del endpoint de conversión

**Decisión:** `POST /api/presupuestos/:id/convertir`.

**Path param:** `id` debe ser entero positivo. Se reutiliza el criterio de `validarIdProyecto` (o un helper equivalente `validarIdPresupuesto`).

**Body (opcional):**

```json
{
  "titulo": "Mural Estándar - Ayuntamiento de Madrid",
  "ubicacion": "Madrid, España"
}
```

Reglas:

- Si el body está ausente o vacío, se usan valores por defecto.
- Si `titulo` o `ubicacion` están presentes, deben ser cadenas no vacías tras `trim`; en caso contrario se responde `400` con mensaje en español.
- Campos desconocidos se ignoran.
- `titulo` por defecto: `Mural <tipo legible> - <cliente>`.
- `ubicacion` por defecto: `Por definir` (obligatorio porque `proyectos.ubicacion` es `NOT NULL`).
- El proyecto se crea con `estado = 'Planificación'`, `cliente = presupuesto.cliente` y `presupuesto = presupuesto.coste_total`.

**Mapeo de tipo de mural para el título sugerido:**

| `tipo_mural` almacenado | Texto legible |
| --- | --- |
| `estandar` | `Estándar` |
| `complejo` | `Complejo` |
| `ultra` | `Ultra Complexo` |
| otro | El valor recibido, sin modificar |

**Respuesta `201`:**

```json
{
  "message": "Presupuesto convertido en proyecto con éxito",
  "data": {
    "proyecto": {
      "id": 12,
      "titulo": "Mural Estándar - CyberCorp Ltd.",
      "cliente": "CyberCorp Ltd.",
      "ubicacion": "Por definir",
      "estado": "Planificación",
      "presupuesto": 18500,
      "creado_en": "2026-12-11 16:00:00"
    },
    "presupuesto": {
      "id": 7,
      "cliente": "CyberCorp Ltd.",
      "superficie_m2": 100,
      "altura_m": 10,
      "tipo_mural": "estandar",
      "fecha_estimada": "2026-12-11T16:00",
      "coste_total": 18500,
      "estado": "Aceptado"
    }
  }
}
```

**Errores:**

| Código | Cuándo | Cuerpo esperado |
| --- | --- | --- |
| `400` | `id` no entero positivo | `{ "error": "El ID del presupuesto debe ser un número entero positivo." }` |
| `400` | `titulo`/`ubicacion` presentes pero inválidos | `{ "error": "El título y la ubicación, si se envían, deben ser textos no vacíos." }` |
| `404` | No existe presupuesto con ese `id` | `{ "error": "Presupuesto no encontrado." }` |
| `409` | `presupuesto.estado === 'Aceptado'` | `{ "error": "El presupuesto ya fue convertido en proyecto (estado Aceptado)." }` |
| `500` | Error de base de datos o fallo inesperado | `{ "error": "No se pudo completar la conversión del presupuesto." }` |

**Rationale:** El contrato devuelve ambos registros para que el frontend refresque sin una segunda consulta y para que la operación sea verificable con `curl`. Los mensajes permanecen en español y usan el formato `{ data }` / `{ error }` ya presente en el backend.

### 3. Atomicidad y prevención de duplicados

**Decisión:** Ejecutar toda la conversión dentro de `db.serialize()` con una transacción explícita:

1. `BEGIN IMMEDIATE`.
2. `SELECT * FROM presupuestos WHERE id = ?` con parámetro.
3. Si no existe: `ROLLBACK` y `404`.
4. Si `estado === 'Aceptado'`: `ROLLBACK` y `409`.
5. Calcular `titulo` y `ubicacion` efectivos.
6. `INSERT INTO proyectos (titulo, cliente, ubicacion, estado, presupuesto) VALUES (?, ?, ?, 'Planificación', ?)`.
7. `UPDATE presupuestos SET estado = 'Aceptado' WHERE id = ? AND (estado IS NULL OR estado <> 'Aceptado')`.
8. Verificar `this.changes === 1`; si no, `ROLLBACK` y `409` (protección ante carrera).
9. Leer el proyecto insertado y el presupuesto actualizado.
10. `COMMIT` y responder `201`.
11. Ante cualquier error en los pasos 6-9: `ROLLBACK` y `500`.

`BEGIN IMMEDIATE` bloquea la escritura al inicio y evita que dos solicitudes concurrentes lean el mismo presupuesto `Pendiente` y creen dos proyectos. La condición del `UPDATE` refuerza la idempotencia.

**Rationale:** `node-sqlite3` no ofrece transacciones async de alto nivel; usar `db.serialize()` con `BEGIN/COMMIT/ROLLBACK` y callbacks anidados es el mecanismo soportado. Se debe garantizar una única respuesta HTTP y no ejecutar `ROLLBACK` después de `COMMIT`.

**Alternativa considerada:** Convertir con dos operaciones independientes (`INSERT` y `UPDATE`). Rechazada porque un fallo intermedio dejaría un proyecto creado con presupuesto `Pendiente` o viceversa.

### 4. Identificador del presupuesto en el frontend

**Decisión:** Guardar el `id` devuelto por `POST /api/presupuestos` en `calculatorForm.dataset.presupuestoId`. Se limpia al calcular de nuevo o al resetear la calculadora. La conversión directa usa ese `id`; si no existe, primero guarda el presupuesto y luego usa el `id` recién devuelto.

**Rationale:** Evita depender de búsquedas por cliente/fecha/importe, que pueden coincidir entre presupuestos. El `dataset` ya se usa para el resto de datos del cálculo, por lo que es coherente con el código existente.

**Alternativa considerada:** Consultar `GET /api/presupuestos` y buscar el último registro coincidente. Rechazada por ambigüedad y por una petición adicional innecesaria.

### 5. Flujo directo desde resultados

**Decisión:** El bloque `#resultados` incluye, tras calcular, un contenedor de acciones con:

- Botón primario destacado **Convertir en Proyecto** (`type="button"`, clase de marca).
- Botón secundario **Autorrellenar formulario** (`type="button"`).

Al pulsar **Convertir en Proyecto**:

1. Si no hay cálculo válido en `dataset.costeTotal`, mostrar error visible y abortar.
2. Si no hay `dataset.presupuestoId`, ejecutar `POST /api/presupuestos` con los datos del cálculo; guardar `data.data.id` en `dataset.presupuestoId`. Si falla, mostrar error y abortar sin llamar a la conversión.
3. Ejecutar `POST /api/presupuestos/{id}/convertir` con `{ titulo: <título sugerido> }` (se omite `ubicacion` para que el backend aplique `Por definir`).
4. En `201`: mostrar mensaje de éxito en `#resultados` (región `aria-live`), deshabilitar el botón con texto **Convertido en Proyecto**, y llamar a `cargarProyectos()` y `cargarPresupuestos()`.
5. En `409`: mostrar aviso visible de que ya fue convertido y refrescar ambas tablas.
6. En otros errores: mostrar mensaje visible con el texto devuelto por la API o un mensaje genérico en español.

Este flujo no depende de que el formulario de proyecto esté completo y no crea proyectos por la ruta `POST /api/proyectos`.

### 6. Flujo de autorrelleno y guardado asistido

**Decisión:** Al pulsar **Autorrellenar formulario**:

1. Si no hay cálculo válido, mostrar error visible y abortar.
2. Limpiar `#proyecto-id` para forzar modo creación.
3. Rellenar `#titulo` con el título sugerido, `#cliente` con `dataset.cliente`, `#presupuesto` con `dataset.costeTotal`, `#estado` con `Planificación` y `#ubicacion` vacío.
4. Cambiar el título del formulario a **Nuevo Proyecto desde Presupuesto** y el botón de envío a **Convertir en Proyecto**.
5. Guardar el origen en `proyectoForm.dataset.origenPresupuestoId` (si existe `dataset.presupuestoId`) o marcar `proyectoForm.dataset.origenPresupuestoPendiente = 'true'`.
6. Hacer `scrollIntoView({ behavior: 'smooth', block: 'start' })` hacia `#proyectos` y enfocar `#ubicacion`; si `#ubicacion` ya tuviera valor, enfocar `#titulo`.
7. Al enviar el formulario con origen de presupuesto, no ejecutar `POST /api/proyectos`; en su lugar:
   - guardar el presupuesto si aún está pendiente de persistir;
   - llamar a `POST /api/presupuestos/{id}/convertir` con `{ titulo, ubicacion }` del formulario;
   - en `201`, mostrar éxito, resetear el formulario, limpiar marcas de origen y refrescar ambas tablas;
   - en `409` o error, mostrar mensaje visible y conservar los datos del formulario para reintentar.
8. Si el formulario no tiene marca de origen, se mantiene el comportamiento actual de crear/editar proyectos.

**Rationale:** El autorrelleno permite revisar o ajustar título/ubicación antes de convertir, y el guardado asistido garantiza que el presupuesto quede `Aceptado` y no se cree un proyecto duplicado por `POST /api/proyectos`. Ambos caminos terminan en el mismo endpoint atómico.

### 7. Mensajes, seguridad de renderizado y refresco

**Decisión:** Añadir un contenedor de mensajes dentro de `#resultados` (o reutilizarlo) con `role="status"` y `aria-live="polite"` para éxitos, y `role="alert"` para errores. Los mensajes nuevos se construyen con `textContent` o `document.createElement`, no concatenando datos de usuario en `innerHTML`.

**Rationale:** Cumple el requisito de errores visibles (no solo `console`) y evita XSS con títulos/clientes introducidos por el usuario. El refresco de tablas tras la conversión mantiene la UI coherente con la base de datos.

**Alternativa considerada:** Usar `alert()` como en el flujo actual. Rechazada porque no es persistente ni uniforme, y dificulta la verificación de mensajes en pantalla.

### 8. Estilos y accesibilidad

**Decisión:** Añadir clases nuevas en `frontend/styles.css` usando variables existentes (`--accent-cyan`, `--accent-magenta`, `--bg-card`, `--text-main`, etc.). No se añaden atributos `style` nuevos en el HTML. El contenedor de acciones usa `display: flex`, `flex-wrap: wrap` y `gap`; en anchos pequeños los botones ocupan `width: 100%`. Los botones son operables con `Tab`/`Enter`/`Espacio`, muestran `:focus-visible` y mantienen contraste suficiente. No se introducen desbordes horizontales a 360 px.

**Rationale:** Coherencia con `aerograff-brand` y `responsive-auditor`, sin reescribir la arquitectura CSS existente.

## Risks / Trade-offs

- **[Riesgo] Doble conversión por doble clic o concurrencia.** Mitigación: `BEGIN IMMEDIATE`, `UPDATE` condicional, verificación de `changes` y `409`.
- **[Riesgo] Migración fallida o base bloqueada.** Mitigación: migración aditiva corta, ejecutada en el arranque; respaldar `backend/aerograff.db` antes del despliegue y verificar `PRAGMA table_info(presupuestos)`.
- **[Riesgo] Presupuestos creados antes del cambio no tienen `estado`.** La migración les asigna `Pendiente`; no hay presupuestos `Aceptado` previos que deban preservarse.
- **[Riesgo] Callbacks anidados de `node-sqlite3` con múltiples respuestas.** Mitigación: una sola función de finalización, bandera de respuesta enviada y `ROLLBACK` solo antes de `COMMIT`.
- **[Riesgo] El `id` del presupuesto se pierde al recargar la página.** Mitigación: el flujo directo solo aplica al presupuesto recién calculado; la conversión de presupuestos históricos por fila queda fuera de alcance.
- **[Trade-off] El flujo de autorrelleno cambia el submit del formulario cuando hay origen de presupuesto.** Se mitiga limpiando las marcas de origen en `resetFormulario()` y documentando el comportamiento en la UI.
- **[Trade-off] `ubicacion` por defecto `Por definir`** evita violar `NOT NULL`, pero obliga a completar la ubicación después; se muestra claramente en el proyecto creado.
- **[Riesgo] Diferencias de sintaxis SQLite en versiones antiguas.** `ADD COLUMN` con `CHECK` y `DEFAULT` es soportado por SQLite moderno; verificar la versión del contenedor antes de desplegar.

## Migration Plan

1. **Respaldo:** copiar `backend/aerograff.db` fuera del contenedor o del volumen persistente antes del despliegue (sin tocar `.env`).
2. **Despliegue del backend:** incluir la actualización de `CREATE TABLE` y la comprobación con `PRAGMA table_info`. En el primer arranque se añade `estado` con `DEFAULT 'Pendiente'`; los registros existentes quedan en `Pendiente`.
3. **Verificación de esquema:** `PRAGMA table_info(presupuestos)` debe mostrar `estado`; `SELECT estado, COUNT(*) FROM presupuestos GROUP BY estado` no debe devolver nulos.
4. **Despliegue del frontend:** los nuevos controles dependen del endpoint de conversión; desplegar después del backend o de forma simultánea.
5. **Rollback:** revertir el código de frontend/backend. La columna `estado` puede permanecer sin afectar a versiones anteriores porque es aditiva; no se requiere `DROP COLUMN`.
6. **Datos:** no se migran ni transforman presupuestos existentes más allá del valor por defecto. No se crean proyectos automáticamente.

## Open Questions

- ¿Se desea en una iteración futura un botón **Convertir** por fila en la tabla histórica de presupuestos? Queda fuera de alcance de este cambio.
- ¿Debe permitirse editar la ubicación directamente en el resultado de la conversión? Por ahora se ajusta en el formulario de proyecto o mediante el flujo de autorrelleno.
- ¿Se requiere registrar el `id` del presupuesto en la tabla `proyectos` para trazabilidad bidireccional? No es necesario para este cambio; se evalúa como mejora futura.
