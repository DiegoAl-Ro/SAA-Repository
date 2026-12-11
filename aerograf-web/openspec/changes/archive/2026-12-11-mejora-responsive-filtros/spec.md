# Spec — mejora-responsive-filtros

Capacidades delta incluidas en este cambio:

- `ui/proyectos-filtros` (nueva)
- `ui/responsive-mobile` (nueva)

Ambas se documentan en este `spec.md` por petición explícita del cambio; al archivar pueden separarse en `openspec/specs/ui/<capacidad>/spec.md`.

## ADDED Requirements — `ui/proyectos-filtros`

### Requirement: Barra de búsqueda y filtro sobre la tabla de murales

La sección de proyectos SHALL mostrar, encima de la tabla "Murales Registrados", una barra con un campo de búsqueda de texto, un selector de estado y un contador de resultados visibles. Los controles SHALL tener `label` asociados y el contenedor SHALL declarar `role="search"`.

#### Scenario: La barra de filtros se muestra al cargar la página
- **WHEN** el usuario abre la página y la sección de proyectos está disponible
- **THEN** existe un campo de búsqueda con `label`, un selector de estado con opciones "Todos", "Planificación", "En Progreso" y "Completado", y un contador de resultados encima de la tabla.

#### Scenario: Navegación por teclado en los controles de filtro
- **WHEN** el usuario navega con la tecla Tab
- **THEN** puede enfocar el campo de búsqueda, el selector de estado y el resto de controles, con foco visible.

### Requirement: Búsqueda de texto en tiempo real por Título, Cliente o Ubicación

Al escribir en el campo de búsqueda, la tabla SHALL filtrarse en tiempo real (sin recargar la página ni hacer peticiones al backend) por coincidencia en Título, Cliente o Ubicación. La comparación SHALL ser insensible a mayúsculas/minúsculas y a acentos.

#### Scenario: El término coincide con parte del título
- **WHEN** el usuario escribe parte de un título en el buscador
- **THEN** solo se muestran los murales cuyo título contiene ese texto.

#### Scenario: El término coincide con cliente o ubicación
- **WHEN** el usuario escribe parte de un cliente o de una ubicación
- **THEN** se muestran los murales cuyo cliente o ubicación contiene ese texto.

#### Scenario: Búsqueda sin distinción de mayúsculas y acentos
- **WHEN** el usuario escribe "ubicacion" o "MADRID"
- **THEN** se encuentran murales con "Ubicación" o "Madrid" respectivamente.

#### Scenario: Se limpia la búsqueda
- **WHEN** el usuario vacía el campo de búsqueda
- **THEN** la tabla vuelve a mostrar los murales que cumplan únicamente el filtro de estado activo (o todos si el estado es "Todos").

### Requirement: Filtro por estado

El selector de estado SHALL permitir filtrar por "Todos", "Planificación", "En Progreso" y "Completado". "Todos" SHALL mostrar todos los estados, incluidos los murales con estado "Cancelado". Seleccionar un estado concreto SHALL mostrar únicamente los murales de ese estado.

#### Scenario: Filtro por un estado concreto
- **WHEN** el usuario selecciona "En Progreso" en el selector
- **THEN** la tabla muestra únicamente los murales cuyo estado es "En Progreso".

#### Scenario: Estado "Todos" incluye cancelados
- **WHEN** el usuario selecciona "Todos"
- **THEN** la tabla muestra todos los murales cargados, incluidos los que tienen estado "Cancelado".

#### Scenario: Búsqueda y estado combinados
- **WHEN** el usuario escribe un texto y además selecciona un estado
- **THEN** la tabla muestra solo los murales que cumplen simultáneamente ambos criterios.

### Requirement: Contador de resultados accesible

El contador SHALL mostrar el número de murales visibles frente al total cargado (por ejemplo, "Mostrando 3 de 12 murales") y SHALL actualizarse en cada cambio de búsqueda o estado. El contador SHALL anunciarse a tecnologías de asistencia mediante `aria-live="polite"`.

#### Scenario: El contador refleja los resultados filtrados
- **WHEN** el usuario aplica una búsqueda o un filtro que reduce los resultados
- **THEN** el contador muestra el número de murales visibles y el total cargado.

#### Scenario: El contador se anuncia al cambiar
- **WHEN** cambia el número de resultados visibles
- **THEN** el texto del contador se actualiza dentro de un elemento con `aria-live="polite"`.

### Requirement: Mensaje de "sin resultados" diferenciado

Si existen proyectos cargados pero ningún mural coincide con los filtros, la tabla SHALL mostrar un mensaje de "sin resultados". Si no existe ningún proyecto cargado, SHALL mostrar el mensaje de "no hay proyectos registrados aún". Ambos mensajes SHALL ser distintos y en español.

#### Scenario: Filtro sin coincidencias
- **WHEN** hay proyectos cargados y la búsqueda/filtro no produce coincidencias
- **THEN** la tabla muestra un mensaje indicando que no hay murales que coincidan con la búsqueda o el filtro.

#### Scenario: Listado realmente vacío
- **WHEN** la API devuelve una lista de proyectos vacía
- **THEN** la tabla muestra un mensaje indicando que no hay proyectos registrados aún.

## ADDED Requirements — `ui/responsive-mobile`

### Requirement: Navbar sin desbordes ni solapamientos en móvil

En pantallas menores de 768px, la cabecera (`header.navbar`) SHALL adaptarse para evitar desbordamiento horizontal, solapamiento entre el logo y los enlaces, o elementos cortados. Se SHALL permitir el ajuste de los enlaces y reducir espaciados y tamaños tipográficos mediante unidades relativas.

#### Scenario: Cabecera a 360px
- **WHEN** la página se visualiza con un ancho de viewport de 360px
- **THEN** el logo y los enlaces de navegación (incluido el botón de tema) permanecen visibles, legibles y sin solaparse, sin generar scroll horizontal en la página.

### Requirement: Panel de control de proyectos adaptable

En pantallas menores de 768px, el contenedor del CRUD SHALL apilarse en una sola columna, con padding reducido, de modo que el formulario y la tarjeta de la tabla se muestren completos sin cortes.

#### Scenario: Formulario y tabla apilados en móvil
- **WHEN** la página se visualiza con un ancho menor de 768px
- **THEN** el formulario y la tabla de proyectos se muestran en columna, ocupando el ancho disponible y sin desbordar horizontalmente.

### Requirement: Tabla con scroll horizontal limpio en móvil

La tabla de murales SHALL mantener un ancho mínimo legible y desplazarse horizontalmente dentro de su contenedor (`.table-wrapper`) cuando el espacio sea insuficiente, sin comprimir el contenido ni provocar desbordamiento horizontal de la página. El mismo comportamiento SHALL aplicarse a la tabla de presupuestos guardados.

#### Scenario: Desplazamiento horizontal contenido
- **WHEN** la tabla es más ancha que la pantalla en un dispositivo móvil
- **THEN** el desplazamiento horizontal ocurre dentro de `.table-wrapper` y la página no se desplaza lateralmente.

#### Scenario: Sin compresión ilegible de celdas
- **WHEN** se visualiza la tabla en un viewport de 360px
- **THEN** las celdas mantienen un ancho legible y el contenido de título, cliente, ubicación, estado y acciones es accesible mediante scroll interno.

### Requirement: Calculadora de presupuestos usable en móvil

En pantallas menores de 768px, la calculadora de presupuestos SHALL apilarse en una columna, con padding reducido y botones a ancho completo sin desbordamiento. La tabla de presupuestos guardados SHALL seguir las mismas reglas que la tabla de proyectos.

#### Scenario: Formulario y resultados de la calculadora apilados
- **WHEN** la página se visualiza con un ancho menor de 768px
- **THEN** el formulario de la calculadora y la tarjeta de resultados se muestran en columna, sin cortes ni desbordamiento.

#### Scenario: Botones de la calculadora sin desborde
- **WHEN** el usuario visualiza los botones "Calcular" y "Enviar Presupuesto" en móvil
- **THEN** ambos se muestran a ancho completo y dentro del contenedor, sin superponerse ni desbordar.

### Requirement: Tipografía y contenido sin desborde horizontal a 360px

La página SHALL evitar el scroll horizontal global en un viewport de 360px. Los títulos principales (hero y secciones) SHALL usar tamaños fluidos (`clamp()` u equivalentes) y las imágenes SHALL ajustarse al ancho del contenedor.

#### Scenario: Sin scroll horizontal global
- **WHEN** se abre la página a 360px de ancho
- **THEN** el documento no presenta desplazamiento horizontal más allá del ancho del viewport.

### Requirement: Preservación del tema claro/oscuro y funciones existentes

Los elementos nuevos y modificados SHALL usar las variables CSS de tema existentes, de modo que la barra de filtros y los ajustes responsive funcionen en modo claro y oscuro. El CRUD de proyectos y la calculadora de presupuestos SHALL seguir funcionando sin regresiones.

#### Scenario: Barra de filtros en modo claro
- **WHEN** la página está en modo claro
- **THEN** los campos, el selector, el contador y el mensaje de sin resultados usan la paleta clara y mantienen contraste legible.

#### Scenario: Barra de filtros en modo oscuro
- **WHEN** la página está en modo oscuro
- **THEN** los campos, el selector, el contador y el mensaje de sin resultados usan la paleta oscura/neón y mantienen contraste legible.

#### Scenario: CRUD y calculadora sin regresiones
- **WHEN** el usuario crea, edita o elimina un proyecto, o calcula y envía un presupuesto
- **THEN** la operación se completa como antes y los filtros activos se preservan tras recargar la lista.

## MODIFIED Requirements

Ninguna. Este cambio es aditivo y no altera requisitos existentes de `ui/light-mode`.
