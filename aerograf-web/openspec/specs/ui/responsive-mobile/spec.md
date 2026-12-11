# ui/responsive-mobile Specification

## Purpose

Garantiza que la interfaz principal de AeroGraff AI sea usable en dispositivos móviles (<768px, validado a 360px) sin desbordes horizontales, cortes ni pérdida de funcionalidad.

## Requirements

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

#### Scenario: Tabla de presupuestos con scroll interno
- **WHEN** la tabla de presupuestos guardados se visualiza en un viewport de 360px
- **THEN** el desplazamiento horizontal ocurre dentro de su `.table-wrapper` y la página no se desplaza lateralmente.
