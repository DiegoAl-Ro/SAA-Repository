# Especificación: convertir presupuesto en proyecto

## Propósito

Definir el comportamiento verificable del cambio `convertir-presupuesto-proyecto`: migración aditiva del estado de presupuestos, endpoint atómico de conversión y experiencia de usuario en la calculadora para convertir un presupuesto en un proyecto de mural sin duplicados ni estados parciales.

## Alcance

Aplica a `backend/index.js`, a la base SQLite `backend/aerograff.db`, a `frontend/index.html`, `frontend/styles.css` y `frontend/app.js`. No incluye autenticación, edición/borrado de presupuestos, conversión masiva ni cambios de infraestructura.

## Requisitos

### Requirement: Migración aditiva de estado en presupuestos
El backend DEBE añadir la columna `estado` a la tabla `presupuestos` si no existe, con valor por defecto `Pendiente`, valores permitidos `Pendiente` y `Aceptado`, sin eliminar ni modificar filas existentes. La comprobación DEBE ser idempotente en cada arranque.

#### Scenario: Base de datos existente sin columna estado
- **WHEN** el backend arranca sobre una base donde `PRAGMA table_info(presupuestos)` no incluye `estado`
- **THEN** se ejecuta `ALTER TABLE presupuestos ADD COLUMN estado TEXT NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'Aceptado'))`
- **AND** todos los presupuestos existentes quedan con `estado = 'Pendiente'`
- **AND** no se pierde ninguna fila ni columna previa.

#### Scenario: Reinicio con la columna ya migrada
- **WHEN** el backend arranca sobre una base donde `estado` ya existe
- **THEN** no se ejecuta ningún `ALTER TABLE` adicional
- **AND** el arranque continúa sin errores de columna duplicada.

#### Scenario: Base de datos nueva
- **WHEN** se crea la tabla `presupuestos` en una base vacía
- **THEN** la definición incluye `estado TEXT NOT NULL DEFAULT 'Pendiente'` con el `CHECK` de valores permitidos.

### Requirement: Exponer el estado en la API de presupuestos
`GET /api/presupuestos` DEBE incluir el campo `estado` en cada presupuesto. `POST /api/presupuestos` DEBE crear el presupuesto con `estado = 'Pendiente'` y DEBE incluir ese campo en la respuesta `201` sin eliminar los campos existentes.

#### Scenario: Listado de presupuestos
- **WHEN** se ejecuta `GET /api/presupuestos`
- **THEN** la respuesta `200` contiene `{ data: [...] }`
- **AND** cada elemento incluye `id`, `cliente`, `superficie_m2`, `altura_m`, `tipo_mural`, `fecha_estimada`, `coste_total` y `estado`.

#### Scenario: Creación de presupuesto
- **WHEN** se ejecuta `POST /api/presupuestos` con datos válidos
- **THEN** la respuesta `201` contiene `{ data: { id, ..., estado: "Pendiente" } }`
- **AND** el registro persistido tiene `estado = 'Pendiente'`.

### Requirement: Endpoint atómico de conversión
El backend DEBE exponer `POST /api/presupuestos/:id/convertir`. El endpoint DEBE validar el `id`, verificar la existencia del presupuesto, crear un proyecto en estado `Planificación` con el cliente y el `coste_total` del presupuesto, marcar el presupuesto como `Aceptado` y devolver ambos registros. Todas las escrituras DEBEN ocurrir en una única transacción con `BEGIN`, `COMMIT` y `ROLLBACK` ante error.

#### Scenario: Conversión exitosa con valores por defecto
- **WHEN** se ejecuta `POST /api/presupuestos/7/convertir` con body vacío sobre un presupuesto `Pendiente` de cliente `CyberCorp Ltd.`, tipo `estandar` y coste `18500`
- **THEN** se crea un proyecto con `estado = "Planificación"`, `cliente = "CyberCorp Ltd."`, `presupuesto = 18500`, `titulo = "Mural Estándar - CyberCorp Ltd."` y `ubicacion = "Por definir"`
- **AND** el presupuesto con `id = 7` queda con `estado = "Aceptado"`
- **AND** la respuesta es `201` con `{ message: "Presupuesto convertido en proyecto con éxito", data: { proyecto, presupuesto } }`
- **AND** `data.proyecto.id` y `data.presupuesto.id` corresponden a los registros persistidos.

#### Scenario: Conversión con título y ubicación personalizados
- **WHEN** se ejecuta `POST /api/presupuestos/8/convertir` con `{ "titulo": "Mural Gran Vía", "ubicacion": "Madrid, España" }`
- **THEN** el proyecto creado usa exactamente `titulo = "Mural Gran Vía"` y `ubicacion = "Madrid, España"`
- **AND** el cliente y el presupuesto provienen del presupuesto `id = 8`.

#### Scenario: Fallo durante la creación del proyecto
- **WHEN** la inserción del proyecto o la actualización del presupuesto falla dentro de la transacción
- **THEN** se ejecuta `ROLLBACK`
- **AND** no queda ningún proyecto creado ni presupuesto marcado como `Aceptado`
- **AND** la respuesta es `500` con `{ error: "No se pudo completar la conversión del presupuesto." }`.

### Requirement: Validación de identificador y cuerpo de conversión
El endpoint DEBE responder `400` si el `id` no es un entero positivo o si `titulo`/`ubicacion` se envían con un valor que no sea una cadena no vacía. DEBE responder `404` si el presupuesto no existe.

#### Scenario: Identificador inválido
- **WHEN** se ejecuta `POST /api/presupuestos/abc/convertir` o `POST /api/presupuestos/0/convertir`
- **THEN** la respuesta es `400`
- **AND** el cuerpo contiene `{ error: "El ID del presupuesto debe ser un número entero positivo." }`
- **AND** no se modifica la base de datos.

#### Scenario: Campos opcionales inválidos
- **WHEN** se ejecuta `POST /api/presupuestos/7/convertir` con `{ "titulo": "   " }` o `{ "ubicacion": 123 }`
- **THEN** la respuesta es `400`
- **AND** el cuerpo contiene `{ error: "El título y la ubicación, si se envían, deben ser textos no vacíos." }`
- **AND** no se modifica la base de datos.

#### Scenario: Presupuesto inexistente
- **WHEN** se ejecuta `POST /api/presupuestos/999999/convertir` sobre un `id` válido que no existe
- **THEN** la respuesta es `404`
- **AND** el cuerpo contiene `{ error: "Presupuesto no encontrado." }`.

### Requirement: Conflicto al convertir un presupuesto ya aceptado
El endpoint DEBE responder `409` si el presupuesto ya tiene `estado = 'Aceptado'`, sin crear un segundo proyecto ni volver a modificar el presupuesto.

#### Scenario: Conversión duplicada
- **WHEN** se ejecuta dos veces `POST /api/presupuestos/7/convertir` y la primera respondió `201`
- **THEN** la segunda respuesta es `409`
- **AND** el cuerpo contiene `{ error: "El presupuesto ya fue convertido en proyecto (estado Aceptado)." }`
- **AND** existe exactamente un proyecto creado por esa conversión
- **AND** el presupuesto sigue en `Aceptado`.

#### Scenario: Conversión concurrente
- **WHEN** dos solicitudes intentan convertir el mismo presupuesto `Pendiente` de forma simultánea
- **THEN** solo una responde `201`
- **AND** la otra responde `409` o `500` sin dejar estados parciales
- **AND** no se crean dos proyectos para el mismo presupuesto.

### Requirement: Seguridad y consistencia del backend
Todas las consultas del endpoint y de la migración DEBEN usar parámetros `?` para los valores de entrada. El backend DEBE validar tipos y rangos antes de escribir, DEBE devolver JSON con mensajes en español y DEBE usar los códigos `200`, `201`, `400`, `404`, `409` y `500` según corresponda. El backend NO DEBE leer ni exponer archivos `.env` ni secretos.

#### Scenario: Intento de inyección SQL en el identificador
- **WHEN** se ejecuta `POST /api/presupuestos/1%20OR%201=1/convertir`
- **THEN** la validación del `id` responde `400`
- **AND** la consulta no se construye por concatenación de cadenas.

#### Scenario: Error inesperado de base de datos
- **WHEN** ocurre un error no controlado durante la conversión
- **THEN** la respuesta es `500` con un mensaje genérico en español
- **AND** no se expone el mensaje interno de SQLite ni rutas del servidor.

### Requirement: Botón de conversión visible tras calcular
El bloque `#resultados` DEBE mostrar un botón destacado **Convertir en Proyecto** después de un cálculo válido, junto al presupuesto estimado. DEBE existir además una acción secundaria **Autorrellenar formulario**. Los controles DEBEN ser `button` con `type="button"` cuando no envíen formularios, DEBEN ser accesibles por teclado y NO DEBEN usar estilos en línea nuevos en el HTML.

#### Scenario: Cálculo válido
- **WHEN** el usuario introduce cliente, superficie, altura y tipo de mural válidos y pulsa **Calcular**
- **THEN** `#resultados` muestra el coste total y los botones **Convertir en Proyecto** y **Autorrellenar formulario**
- **AND** ambos botones son enfocables con `Tab` y activables con `Enter` o `Espacio`.

#### Scenario: Cálculo inválido
- **WHEN** el usuario pulsa **Convertir en Proyecto** o **Autorrellenar formulario** sin un cálculo válido previo
- **THEN** se muestra un mensaje visible en español indicando que primero debe calcular un presupuesto
- **AND** no se realiza ninguna llamada a la API.

### Requirement: Conversión directa desde los resultados
Al pulsar **Convertir en Proyecto**, el frontend DEBE usar el `id` del presupuesto guardado en `calculatorForm.dataset.presupuestoId`. Si no existe, DEBE guardar primero el presupuesto con `POST /api/presupuestos`, almacenar el `id` devuelto en `dataset.presupuestoId` y luego invocar `POST /api/presupuestos/{id}/convertir`. En éxito DEBE mostrar un mensaje visible, refrescar las tablas de proyectos y presupuestos y deshabilitar el botón para evitar duplicados.

#### Scenario: Presupuesto aún no guardado
- **WHEN** el usuario calcula un presupuesto y pulsa **Convertir en Proyecto** sin haber pulsado antes **Enviar Presupuesto**
- **THEN** el frontend ejecuta `POST /api/presupuestos` y guarda `data.data.id` en `calculatorForm.dataset.presupuestoId`
- **AND** ejecuta `POST /api/presupuestos/{id}/convertir` con el título sugerido
- **AND** en `201` muestra el mensaje de éxito y refresca ambas tablas.

#### Scenario: Presupuesto ya guardado en la sesión
- **WHEN** el usuario ya guardó el presupuesto y `calculatorForm.dataset.presupuestoId` contiene su `id`
- **THEN** al pulsar **Convertir en Proyecto** solo se ejecuta `POST /api/presupuestos/{id}/convertir`
- **AND** no se crea un segundo presupuesto.

#### Scenario: Conversión exitosa en la interfaz
- **WHEN** la llamada de conversión responde `201`
- **THEN** se muestra un mensaje visible de éxito en `#resultados`
- **AND** el botón **Convertir en Proyecto** queda deshabilitado con el texto **Convertido en Proyecto**
- **AND** las tablas `#tabla-proyectos-body` y `#tabla-presupuestos-body` se recargan y reflejan el nuevo proyecto y el estado `Aceptado`.

#### Scenario: Conversión duplicada en la interfaz
- **WHEN** la llamada de conversión responde `409`
- **THEN** se muestra un mensaje visible en español indicando que el presupuesto ya fue convertido
- **AND** se refrescan ambas tablas
- **AND** no se muestra solo un error en `console`.

### Requirement: Autorrelleno del formulario de proyecto
Al pulsar **Autorrellenar formulario**, el frontend DEBE rellenar el formulario de proyecto con el título sugerido, el cliente, el importe del cálculo y el estado `Planificación`, DEBE limpiar el campo oculto de edición, DEBE desplazarse suavemente a la sección de proyectos y DEBE enfocar el campo de ubicación (o el de título si la ubicación ya tuviera valor). El guardado posterior DEBE usar el endpoint de conversión para no crear proyectos duplicados.

#### Scenario: Autorrelleno desde un cálculo válido
- **WHEN** el usuario pulsa **Autorrellenar formulario** tras un cálculo válido
- **THEN** `#titulo` contiene `Mural <tipo legible> - <cliente>`, `#cliente` contiene el cliente del cálculo, `#presupuesto` contiene el coste total y `#estado` vale `Planificación`
- **AND** `#proyecto-id` queda vacío
- **AND** la vista se desplaza a la sección de proyectos y el foco está en `#ubicacion`.

#### Scenario: Guardado asistido desde el formulario
- **WHEN** el usuario completa la ubicación y envía el formulario que fue autorrellenado desde un presupuesto
- **THEN** el frontend no ejecuta `POST /api/proyectos`
- **AND** guarda el presupuesto si aún no estaba persistido y ejecuta `POST /api/presupuestos/{id}/convertir` con `{ titulo, ubicacion }`
- **AND** en `201` muestra éxito, resetea el formulario y refresca ambas tablas
- **AND** en `409` o error muestra un mensaje visible y conserva los datos para reintentar.

### Requirement: Mensajes de error visibles y refresco
Los errores de las llamadas de cálculo, guardado y conversión DEBEN mostrarse en la interfaz con texto en español. Los nuevos mensajes DEBEN construirse con APIs seguras del DOM (`textContent` o nodos creados) y NO DEBEN insertar datos de usuario sin escapar en `innerHTML`. Tras una conversión exitosa o un conflicto, las tablas de proyectos y presupuestos DEBEN refrescarse.

#### Scenario: Error de red durante la conversión
- **WHEN** `POST /api/presupuestos/{id}/convertir` falla por red o responde `500`
- **THEN** se muestra un mensaje visible en español en `#resultados` o en el formulario de proyecto
- **AND** el botón de conversión vuelve a estar habilitado para reintentar
- **AND** no se pierde el cálculo ni los datos del formulario.

#### Scenario: Datos de usuario con caracteres HTML
- **WHEN** el cliente contiene texto como `<img src=x onerror=alert(1)>`
- **THEN** el texto se muestra literalmente en el mensaje o el título
- **AND** no se ejecuta HTML ni JavaScript inyectado.

### Requirement: Responsive y accesibilidad
La nueva interfaz DEBE mantener la identidad visual `aerograff-brand` con variables CSS existentes, DEBE ser usable sin desbordes horizontales a 360 px, DEBE respetar el contraste y DEBE incluir foco visible en los controles. Los mensajes importantes DEBEN estar asociados a regiones `aria-live` o `role="status"`/`role="alert"`.

#### Scenario: Vista móvil de 360 px
- **WHEN** se abre la calculadora y los resultados en un viewport de 360 px de ancho
- **THEN** los botones **Convertir en Proyecto** y **Autorrellenar formulario** se muestran completos y sin desbordamiento horizontal
- **AND** el texto del presupuesto y los mensajes son legibles.

#### Scenario: Navegación por teclado
- **WHEN** el usuario navega con `Tab` por la calculadora y los resultados
- **THEN** puede enfocar y activar ambos botones
- **AND** el foco visible permite identificar el control activo.

#### Scenario: Anuncio de resultado
- **WHEN** la conversión termina con éxito o error
- **THEN** el mensaje se publica en una región `aria-live` o `role="status"`/`role="alert"`
- **AND** el usuario no depende únicamente de un cambio visual o de `console`.

## Trazabilidad

- Contrato del endpoint y migración: `specs/presupuestos/convertir-proyecto/spec.md`.
- Comportamiento de la interfaz: `specs/ui/convertir-presupuesto-proyecto/spec.md`.
- Decisiones técnicas: `design.md`.
- Tareas de implementación y verificación: `tasks.md`.
