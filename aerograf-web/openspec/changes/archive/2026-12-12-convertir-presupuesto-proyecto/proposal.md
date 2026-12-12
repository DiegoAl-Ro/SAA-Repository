# Propuesta: convertir un presupuesto en proyecto

## Why

En AeroGraff AI la calculadora ya genera y guarda presupuestos B2B, pero convertirlos en un proyecto de mural es un proceso manual: el operador debe copiar cliente, importe y datos asociados al formulario de proyectos. Esto provoca duplicidad de captura, errores de transcripción y presupuestos que quedan sin trazabilidad respecto al proyecto ejecutado.

Se necesita un flujo único, atómico y auditable que convierta un presupuesto guardado en un proyecto en estado `Planificación`, marque el presupuesto como `Aceptado` y exponga el resultado tanto en la API como en la interfaz. La tabla `presupuestos` actual no tiene columna `estado`, por lo que el cambio incluye una migración aditiva segura que no altere los datos existentes.

## What Changes

- Añadir la columna `estado` a la tabla `presupuestos` mediante migración aditiva e idempotente, con valores permitidos `Pendiente` (por defecto) y `Aceptado`.
- Exponer `estado` en `GET /api/presupuestos` y en la respuesta de creación de presupuestos, sin romper consumidores existentes.
- Crear `POST /api/presupuestos/:id/convertir` que:
  - valide el identificador y la existencia del presupuesto;
  - reciba opcionalmente `titulo` y `ubicacion`;
  - cree un proyecto en estado `Planificación` con cliente e importe tomados del presupuesto;
  - use título sugerido y ubicación por defecto `Por definir` cuando no se envíen;
  - marque el presupuesto como `Aceptado` dentro de una transacción atómica;
  - devuelva `201` con proyecto y presupuesto actualizados;
  - responda `409` si el presupuesto ya fue aceptado.
- Añadir en el bloque de resultados de la calculadora un botón destacado **Convertir en Proyecto** y una acción secundaria **Autorrellenar formulario**:
  - la conversión directa guarda el presupuesto si aún no existe y usa el `id` devuelto por `POST /api/presupuestos`;
  - el autorrelleno completa el formulario de proyecto y, al guardar, reutiliza el endpoint de conversión para evitar proyectos duplicados;
  - ambos flujos muestran errores en pantalla y refrescan las tablas de proyectos y presupuestos.
- Aplicar la identidad visual `aerograff-brand` y las reglas `responsive-auditor` (sin estilos en línea nuevos, teclado, foco visible, sin desbordes a 360 px).

## Capabilities

### New Capabilities

- `presupuestos/convertir-proyecto`: contrato HTTP de conversión, validación, atomicidad, conflicto de duplicados y migración de `estado` en presupuestos.
- `ui/convertir-presupuesto-proyecto`: botón de conversión, autorrelleno del formulario, conversión directa, mensajes de error visibles, refresco de tablas y accesibilidad/responsive.

### Modified Capabilities

- Ninguna capacidad consolidada en `openspec/specs/` cambia sus requisitos. El cambio es aditivo sobre el contrato de datos de `presupuestos` y sobre la interfaz de la calculadora.

## Impact

- **Backend:** `backend/index.js` (migración de esquema, endpoint de conversión, respuesta de presupuestos con `estado`).
- **Base de datos:** `backend/aerograff.db`, columna `estado` en `presupuestos`; sin pérdida de filas existentes.
- **Frontend:** `frontend/index.html` (estructura accesible de acciones y mensajes), `frontend/styles.css` (botón destacado, mensajes y responsive), `frontend/app.js` (estado del presupuesto, autorrelleno, conversión directa, refresco y errores visibles).
- **API:** nuevo endpoint y campo aditivo `estado`; no se eliminan ni renombran rutas existentes.
- **Docker/Render:** sin cambios de configuración; la migración se ejecuta al arrancar el backend y debe ser compatible con el volumen SQLite persistente.
- **Seguridad:** consultas parametrizadas, validación de tipos y rangos, códigos HTTP correctos, sin lectura de `.env` ni exposición de secretos.
- **Accesibilidad:** acciones operables por teclado, foco visible, mensajes anunciados y diseño sin desbordes horizontales a 360 px.

## Fuera de alcance

- Autenticación, autorización por roles o multi-tenant.
- Edición o borrado de presupuestos.
- Conversión masiva o programada de presupuestos.
- Reversión automática de un presupuesto `Aceptado` a `Pendiente`.
- Botón de conversión por fila en la tabla histórica de presupuestos (solo se especifica el flujo desde el bloque de resultados de la calculadora).
- Notificaciones por correo, integraciones externas o generación de PDF.
- Cambios de diseño ajeno a la calculadora y al formulario de proyectos.
- Lectura, escritura o exposición de archivos `.env` o secretos.

## Riesgos de alto nivel

- **Duplicados por doble clic o concurrencia:** se mitiga con transacción `BEGIN IMMEDIATE`, actualización condicional y respuesta `409`.
- **Migración sobre bases existentes:** se mitiga con `PRAGMA table_info` y `ALTER TABLE ... ADD COLUMN` con valor por defecto no nulo.
- **Pérdida de contexto del presupuesto recién creado:** se mitiga guardando el `id` devuelto por `POST /api/presupuestos` en el estado del formulario de la calculadora.
- **Inyección de contenido en la interfaz:** se mitiga construyendo los nuevos nodos con APIs seguras del DOM y escapando cualquier dato de usuario antes de insertarlo como HTML.
