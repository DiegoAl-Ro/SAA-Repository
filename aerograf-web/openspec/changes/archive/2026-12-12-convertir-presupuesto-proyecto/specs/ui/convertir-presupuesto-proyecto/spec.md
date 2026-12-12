# Spec Delta: ui/convertir-presupuesto-proyecto

## Purpose

Define la experiencia de la calculadora y del formulario de proyectos para convertir un presupuesto en un proyecto, incluyendo autorrelleno, conversión directa, mensajes visibles, refresco de tablas, accesibilidad y responsive.

## ADDED Requirements

### Requirement: Acciones visibles después de calcular
Tras un cálculo válido, el bloque `#resultados` DEBE (SHALL) mostrar el coste estimado y un botón destacado **Convertir en Proyecto**, junto con una acción secundaria **Autorrellenar formulario**. Los controles DEBEN ser botones accesibles por teclado y NO DEBEN introducir estilos en línea nuevos en el HTML.

#### Scenario: Cálculo válido
- **WHEN** el usuario completa cliente, superficie, altura y tipo de mural válidos y pulsa **Calcular**
- **THEN** `#resultados` muestra el coste total
- **AND** muestra los botones **Convertir en Proyecto** y **Autorrellenar formulario**
- **AND** ambos son enfocables con `Tab` y activables con `Enter` o `Espacio`.

#### Scenario: Sin cálculo previo
- **WHEN** el usuario intenta convertir o autorrellenar sin un cálculo válido
- **THEN** se muestra un mensaje visible en español
- **AND** no se ejecuta ninguna llamada a la API.

### Requirement: Persistencia del identificador del presupuesto
El frontend DEBE (SHALL) guardar el `id` devuelto por `POST /api/presupuestos` en `calculatorForm.dataset.presupuestoId` y DEBE limpiarlo al calcular de nuevo o al resetear la calculadora. La conversión directa DEBE usar ese `id`.

#### Scenario: Presupuesto recién guardado
- **WHEN** `POST /api/presupuestos` responde `201` con `data.id`
- **THEN** `calculatorForm.dataset.presupuestoId` contiene ese `id`
- **AND** una conversión posterior reutiliza el mismo presupuesto.

#### Scenario: Nuevo cálculo
- **WHEN** el usuario pulsa **Calcular** de nuevo
- **THEN** se limpia cualquier `presupuestoId` anterior antes de asociar el nuevo cálculo.

### Requirement: Conversión directa desde los resultados
Al pulsar **Convertir en Proyecto**, el frontend DEBE (SHALL) guardar el presupuesto si aún no existe, obtener su `id` de la respuesta y llamar a `POST /api/presupuestos/{id}/convertir`. En éxito DEBE mostrar un mensaje visible, deshabilitar el botón y refrescar las tablas de proyectos y presupuestos.

#### Scenario: Presupuesto no guardado todavía
- **WHEN** el usuario pulsa **Convertir en Proyecto** después de calcular sin haber pulsado **Enviar Presupuesto**
- **THEN** el frontend ejecuta `POST /api/presupuestos` y guarda `data.data.id` en `dataset.presupuestoId`
- **AND** ejecuta `POST /api/presupuestos/{id}/convertir` con `{ titulo: <título sugerido> }`
- **AND** en `201` muestra éxito y refresca ambas tablas.

#### Scenario: Presupuesto ya guardado
- **WHEN** `dataset.presupuestoId` ya tiene un `id`
- **THEN** el frontend solo ejecuta `POST /api/presupuestos/{id}/convertir`
- **AND** no crea un segundo presupuesto.

#### Scenario: Conversión exitosa
- **WHEN** la conversión responde `201`
- **THEN** `#resultados` muestra un mensaje de éxito en español
- **AND** el botón queda deshabilitado con el texto **Convertido en Proyecto**
- **AND** `#tabla-proyectos-body` muestra el nuevo proyecto con estado `Planificación`
- **AND** `#tabla-presupuestos-body` muestra el presupuesto con estado `Aceptado`.

#### Scenario: Presupuesto ya convertido
- **WHEN** la conversión responde `409`
- **THEN** se muestra un mensaje visible indicando que ya fue convertido
- **AND** se refrescan ambas tablas
- **AND** no se muestra el error únicamente en `console`.

### Requirement: Autorrelleno del formulario de proyecto
Al pulsar **Autorrellenar formulario**, el frontend DEBE (SHALL) completar `#titulo`, `#cliente`, `#presupuesto` y `#estado` con los datos del cálculo, DEBE limpiar `#proyecto-id`, DEBE desplazarse suavemente a la sección de proyectos y DEBE enfocar `#ubicacion` (o `#titulo` si la ubicación ya tuviera valor).

#### Scenario: Autorrelleno correcto
- **WHEN** el usuario pulsa **Autorrellenar formulario** tras un cálculo válido
- **THEN** `#titulo` contiene `Mural <tipo legible> - <cliente>`
- **AND** `#cliente` contiene el cliente del cálculo
- **AND** `#presupuesto` contiene el coste total
- **AND** `#estado` vale `Planificación`
- **AND** `#proyecto-id` está vacío
- **AND** la sección de proyectos queda visible y el foco está en `#ubicacion`.

#### Scenario: Ubicación ya informada
- **WHEN** el autorrelleno se ejecuta y `#ubicacion` ya tiene un valor no vacío
- **THEN** el foco se coloca en `#titulo`
- **AND** no se borra el valor existente de la ubicación sin confirmación.

### Requirement: Guardado asistido sin duplicar proyectos
Cuando el formulario de proyecto tenga origen en un presupuesto, su envío DEBE (SHALL) usar el endpoint de conversión en lugar de `POST /api/proyectos`. Si el presupuesto aún no está guardado, DEBE guardarlo antes. En éxito DEBE resetear el formulario y refrescar ambas tablas. En conflicto o error DEBE mostrar un mensaje visible y conservar los datos.

#### Scenario: Envío del formulario autorrellenado
- **WHEN** el usuario completa la ubicación y envía un formulario con marca de origen de presupuesto
- **THEN** no se ejecuta `POST /api/proyectos`
- **AND** se guarda el presupuesto si hacía falta y se ejecuta `POST /api/presupuestos/{id}/convertir` con `{ titulo, ubicacion }`
- **AND** en `201` se muestra éxito, se resetea el formulario y se refrescan ambas tablas.

#### Scenario: Conflicto en el guardado asistido
- **WHEN** el endpoint de conversión responde `409`
- **THEN** se muestra un mensaje visible en español
- **AND** el formulario conserva los valores introducidos para revisión
- **AND** se refrescan las tablas para reflejar el estado real.

### Requirement: Errores visibles y renderizado seguro
Los errores de red, validación o servidor DEBEN (SHALL) mostrarse en la interfaz con texto en español. Los mensajes y títulos DEBEN construirse con `textContent` o nodos del DOM, sin concatenar datos de usuario sin escapar en `innerHTML`.

#### Scenario: Error de red
- **WHEN** falla una llamada de guardado o conversión
- **THEN** se muestra un mensaje visible en `#resultados` o en el formulario de proyecto
- **AND** el botón correspondiente vuelve a estar habilitado para reintentar
- **AND** no se pierde el cálculo ni los datos ya introducidos.

#### Scenario: Cliente con HTML
- **WHEN** el nombre del cliente contiene etiquetas o atributos HTML
- **THEN** se muestra como texto literal
- **AND** no se ejecuta HTML ni JavaScript inyectado.

### Requirement: Identidad visual, responsive y accesibilidad
La interfaz nueva DEBE (SHALL) usar variables CSS existentes de AeroGraff AI, mantener el tono B2B en español y evitar estilos en línea nuevos. DEBE ser usable a 360 px sin desbordes horizontales, con contraste suficiente, foco visible y mensajes anunciados mediante `aria-live` o `role="status"`/`role="alert"`.

#### Scenario: Viewport de 360 px
- **WHEN** se muestran los resultados y las acciones en un ancho de 360 px
- **THEN** los botones se ajustan o apilan sin desbordamiento horizontal
- **AND** el texto del presupuesto y los mensajes son legibles.

#### Scenario: Navegación por teclado
- **WHEN** el usuario navega con `Tab`
- **THEN** puede enfocar y activar los botones de conversión y autorrelleno
- **AND** el foco visible identifica el control activo.

#### Scenario: Anuncio de estado
- **WHEN** finaliza una conversión con éxito, conflicto o error
- **THEN** el mensaje se publica en una región `aria-live` o `role="status"`/`role="alert"`.
