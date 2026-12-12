# Evidencia dev-frontend: convertir-presupuesto-proyecto

## Alcance
- Archivos modificados: `frontend/index.html`, `frontend/styles.css`, `frontend/app.js`.
- Sin cambios en `backend/`, `openspec/**` ni `tasks.md`.
- No se leyeron archivos `.env` ni secretos.

## Skills aplicadas
- `aerograff-brand`: se mantuvo estética oscura/neón con variables CSS existentes (`--accent-cyan`, `--accent-magenta`, `--bg-card`, `--bg-input`, `--text-main`, `--border-color`), sin estilos inline nuevos; HTML semántico y textos B2B en español; labels ya asociados.
- `responsive-auditor`: acciones con Flexbox (`display:flex; flex-wrap:wrap; gap`) y botones que colapsan a 100% en móvil; foco visible con `:focus-visible`; mensajes con `role="status"/aria-live="polite"` y `role="alert"` según error; sin desbordes esperados a 360px por uso de `width:100%`, `min-width:0`, `flex-wrap` y tabla con `overflow-x:auto`.

## Cambios implementados

### HTML (`frontend/index.html`)
- En `#resultados` se añadió contenedor de acciones `#conversion-actions` (oculto por defecto con clase `hidden`) con:
  - importe estimado (`#conversion-importe`).
  - botón primario `#btn-convertir-proyecto` (`type="button"`).
  - botón secundario `#btn-autorrellenar-proyecto` (`type="button"`).
- Se añadió región de mensajes `#conversion-feedback` con `role="status"` y `aria-live="polite"`.
- Se añadió columna `Estado` en tabla de presupuestos guardados.
- No se añadieron atributos `style` nuevos.

### CSS (`frontend/styles.css`)
- Nuevas clases: `.conversion-actions`, `.conversion-actions-buttons`, `.btn-convertir-proyecto`, `.btn-autorrellenar-proyecto`, `.conversion-feedback*`, `.form-feedback*`, `.calculator-error`, `.conversion-importe`.
- Botón primario con gradiente de marca (`--accent-cyan` + `--accent-magenta`), secundario con borde cian y fondo transparente.
- Estados `:hover` y `:focus-visible`; `:disabled` para evitar doble envío.
- Layout responsive: `flex-wrap` + `gap`; en `@media (max-width: 480px)` botones/formularios en columna y `width:100%`.
- Compatible con tema claro/oscuro por uso exclusivo de variables existentes.

### JS (`frontend/app.js`)
- Nuevas referencias DOM para acciones/mensajes y constantes de textos.
- Utilidades:
  - `obtenerEtiquetaTipoMural()` (mapeo estandar/complejo/ultra).
  - `generarTituloSugerido(cliente, tipoMural)` reutilizada por flujo directo y autorrelleno.
  - `limpiarMensajeConversion()/mostrarMensajeConversion()` y mensajes de formulario con `textContent` (sin `innerHTML` con datos de usuario).
  - `obtenerDatosCalculo()` usa `calculatorForm.dataset` (cálculo válido).
  - `guardarPresupuestoSiHaceFalta()` guarda solo si no existe `dataset.presupuestoId` y devuelve el id.
  - `convertirPresupuestoPorApi()` encapsula `POST /api/presupuestos/{id}/convertir`.
- Cálculo (`calcularPresupuesto()`):
  - valida datos; limpia `dataset.presupuestoId` en cada cálculo nuevo; guarda datos en dataset.
  - muestra resultados y acciones; resetea estado del botón de conversión/mensajes.
- Guardado manual (`enviarCalculadora()`):
  - guarda presupuesto si falta, conserva `dataset.presupuestoId`, muestra mensaje de éxito y deja disponible la conversión (no duplica en conversión posterior).
  - maneja error visible y rehabilita botón.
- Conversión directa (`convertirPresupuestoEnProyecto()`):
  - exige cálculo válido; si no hay `presupuestoId` guarda primero.
  - llama a `POST /api/presupuestos/{id}/convertir` con `{ titulo }` sugerido (sin ubicación; backend aplica "Por definir").
  - en 201: mensaje éxito, deshabilita botón como "Convertido en Proyecto", refresca proyectos y presupuestos.
  - en 409: mensaje visible, deshabilita botón, refresca tablas.
  - otros errores/red: mensaje visible en español y botón rehabilitado.
- Autorrelleno (`autorrellenarFormularioProyecto()`):
  - exige cálculo válido; limpia `#proyecto-id`; rellena título sugerido, cliente, presupuesto y estado `Planificación`; ubicación vacía.
  - cambia título/botón del formulario a modo "Nuevo Proyecto desde Presupuesto" / "Convertir en Proyecto".
  - marca origen (`dataset.origenPresupuestoId` o `dataset.origenPresupuestoPendiente='true'`).
  - scroll suave a `#proyectos` y foco en `#ubicacion`.
- Submit de formulario (`guardarProyecto()`):
  - si hay origen de presupuesto y no es edición: NO usa `POST /api/proyectos`; guarda presupuesto si falta y llama a conversión con `{ titulo, ubicacion }`.
  - 201: mensaje de éxito, reset formulario, refresco de tablas. 409/error: mensaje visible, conserva datos.
  - sin origen: flujo create/update existente intacto.
- `resetFormulario()` limpia marcas de origen y mensajes, restaura textos por defecto.
- `prepararEdicion()` limpia origen/mensaje para no contaminar edición.
- `renderTablaPresupuestos()` muestra columna estado (badge) y usa etiqueta legible de tipo; maneja respuesta JSON robusta.

## Verificación realizada
- `node --check frontend/app.js`: OK (sin salida, exit code 0).
- Parseo HTML básico con `python3` (`html.parser`): OK.
- Revisión estática:
  - IDs referenciados en JS existen en HTML.
  - Botones de conversión/autorrelleno son `type="button"`.
  - Sin atributos `style` nuevos en la sección de calculadora.
  - Mensajes de conversión usan `textContent`/clases; no se concatenan datos de usuario en `innerHTML` en los flujos nuevos.
  - `role="status"`, `aria-live="polite"` y `role="alert"` para errores.

## Checklist accesibilidad/responsive (razonada)
- 360 px: botones de acciones pasan a columna (`@media max-width:480px`), `width:100%`, contenedor con `flex-wrap`; no se esperan desbordes horizontales. Tabla conserva `overflow-x:auto`.
- 768 px: grids de calculadora/CRUD en una columna (regla existente), acciones pueden envolver en dos líneas.
- Escritorio: acciones en fila con `flex: 1 1 14rem`.
- Teclado: botones nativos `button` enfocables/activables por Enter/Espacio; `:focus-visible` con contraste de marca.
- Contraste: textos usan `--text-main`/`--text-muted` sobre `--bg-card`/`--bg-input`; bordes de estado cyan/magenta visibles en ambos temas.
- Mensajes: publicados en región con `aria-live`/`role` según éxito/error.
- No se usó `alert()` en los nuevos flujos de conversión/guardado de presupuesto/autorrelleno.

## Notas para QA
- Verificar flujo directo: calcular -> Convertir en Proyecto (sin guardar manual) crea 1 presupuesto y 1 proyecto, botón queda deshabilitado "Convertido en Proyecto".
- Verificar que tras "Enviar Presupuesto" no se duplica al convertir (reutiliza `dataset.presupuestoId`).
- Verificar autorrelleno: rellena campos, limpia proyecto-id, estado Planificación, foco en ubicación, scroll a sección.
- Verificar submit asistido: usa `/convertir` (no `/api/proyectos`), conserva datos en error/409, resetea en 201.
- Verificar 409 y errores de red muestran mensaje visible y no bloquean botón.
- Verificar tema claro/oscuro y 360/768/desktop.
- Backend esperado según contrato del cambio; no se arrancó E2E real aquí porque el backend puede estar siendo implementado en paralelo.
