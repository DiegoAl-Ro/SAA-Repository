# ui/proyectos-filtros Specification

## Purpose

Permite localizar murales registrados de forma rápida mediante búsqueda textual y filtro por estado en la tabla de proyectos, con retroalimentación accesible del número de resultados visibles.

## Requirements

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
