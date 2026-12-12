const usaApiLocalExterna = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '3000';
const API_BASE_URL = usaApiLocalExterna ? 'http://localhost:3000' : '';
const API_URL = `${API_BASE_URL}/api/proyectos`;
const BUDGET_API_URL = `${API_BASE_URL}/api/presupuestos`;

// Elementos del DOM
const proyectoForm = document.getElementById('proyecto-form');
const proyectoIdInput = document.getElementById('proyecto-id');
const tituloInput = document.getElementById('titulo');
const clienteInput = document.getElementById('cliente');
const ubicacionInput = document.getElementById('ubicacion');
const estadoSelect = document.getElementById('estado');
const presupuestoInput = document.getElementById('presupuesto');
const tablaBody = document.getElementById('tabla-proyectos-body');
const filtroTexto = document.getElementById('filtro-texto');
const filtroEstado = document.getElementById('filtro-estado');
const contadorResultados = document.getElementById('contador-resultados');
const formTitle = document.getElementById('form-title');
const btnSubmit = document.getElementById('btn-submit');
const btnCancel = document.getElementById('btn-cancel');
const calculatorForm = document.getElementById('calculator-form');
const btnCalcular = document.getElementById('btn-calcular');
const btnEnviar = document.getElementById('btn-enviar');
const resultadosDiv = document.getElementById('resultados');
const tablaPresupuestosBody = document.getElementById('tabla-presupuestos-body');
const conversionActions = document.getElementById('conversion-actions');
const conversionImporte = document.getElementById('conversion-importe');
const conversionFeedback = document.getElementById('conversion-feedback');
const btnConvertirProyecto = document.getElementById('btn-convertir-proyecto');
const btnAutorrellenarProyecto = document.getElementById('btn-autorrellenar-proyecto');
const proyectosSection = document.getElementById('proyectos');

const FORM_TITLE_DEFAULT = 'Registrar Nuevo Proyecto';
const FORM_SUBMIT_DEFAULT = 'Guardar Proyecto';
const FORM_TITLE_DESDE_PRESUPUESTO = 'Nuevo Proyecto desde Presupuesto';
const FORM_SUBMIT_DESDE_PRESUPUESTO = 'Convertir en Proyecto';
const CONVERSION_BTN_DEFAULT = 'Convertir en Proyecto';
const CONVERSION_BTN_DONE = 'Convertido en Proyecto';

let proyectosCargados = [];

// --- GESTIÓN DE TEMA (MODO CLARO / OSCURO) ---
const THEME_STORAGE_KEY = 'aerograff-theme';
const themeToggleBtn = document.getElementById('theme-toggle');

// Resolver el tema: localStorage > prefers-color-scheme > dark por defecto
function resolveInitialTheme() {
  let storedTheme = null;
  try {
    storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  } catch (e) {
    // localStorage no disponible (navegación privada, etc.)
    storedTheme = null;
  }
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (themeToggleBtn) {
    themeToggleBtn.textContent = theme === 'dark' ? '🌙' : '☀️';
  }
}

function persistTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (e) {
    // Ignorar fallos de almacenamiento
  }
}

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', () => {
  const initialTheme = resolveInitialTheme();
  applyTheme(initialTheme);
  themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    persistTheme(next);
  });

  if (filtroTexto) {
    filtroTexto.addEventListener('input', actualizarVistaProyectos);
  }
  if (filtroEstado) {
    filtroEstado.addEventListener('change', actualizarVistaProyectos);
  }

  cargarProyectos();
  proyectoForm.addEventListener('submit', guardarProyecto);
  btnCancel.addEventListener('click', resetFormulario);
  cargarPresupuestos();
  calculatorForm.addEventListener('submit', enviarCalculadora);
  btnEnviar.addEventListener('click', enviarCalculadora);
  btnCalcular.addEventListener('click', calcularPresupuesto);
  btnConvertirProyecto.addEventListener('click', convertirPresupuestoEnProyecto);
  btnAutorrellenarProyecto.addEventListener('click', autorrellenarFormularioProyecto);
});

// 1. OBTENER Y MOSTRAR PROYECTOS (READ)
async function cargarProyectos() {
  try {
    const response = await fetch(API_URL);
    const result = await response.json();
    proyectosCargados = Array.isArray(result.data) ? result.data : [];
    actualizarVistaProyectos();
  } catch (error) {
    console.error('Error al cargar proyectos:', error);
    proyectosCargados = [];
    if (contadorResultados) {
      contadorResultados.textContent = 'Mostrando 0 de 0 murales';
    }
    tablaBody.innerHTML = `<tr><td colspan="7" class="tabla-error">Error al conectar con la API (puerto 3000).</td></tr>`;
  }
}

function normalizarTexto(str) {
  return String(str ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function aplicarFiltros() {
  const termino = normalizarTexto(filtroTexto ? filtroTexto.value : '');
  const estado = filtroEstado ? filtroEstado.value : '';

  return proyectosCargados.filter((p) => {
    const coincideTexto = termino === '' ||
      normalizarTexto(p.titulo).includes(termino) ||
      normalizarTexto(p.cliente).includes(termino) ||
      normalizarTexto(p.ubicacion).includes(termino);
    const coincideEstado = estado === '' || p.estado === estado;
    return coincideTexto && coincideEstado;
  });
}

function actualizarVistaProyectos() {
  const visibles = aplicarFiltros();
  renderTabla(visibles);
  if (contadorResultados) {
    contadorResultados.textContent = `Mostrando ${visibles.length} de ${proyectosCargados.length} murales`;
  }
}

// Renderizar filas de la tabla
function renderTabla(proyectos) {
  tablaBody.innerHTML = '';

  if (!proyectos || proyectos.length === 0) {
    const mensaje = proyectosCargados.length > 0
      ? 'No hay murales que coincidan con la búsqueda o el filtro.'
      : 'No hay proyectos registrados aún.';
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = 'tabla-mensaje';
    td.textContent = mensaje;
    tr.appendChild(td);
    tablaBody.appendChild(tr);
    return;
  }

  proyectos.forEach((p) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>#${p.id}</td>
      <td><strong>${p.titulo}</strong></td>
      <td>${p.cliente}</td>
      <td>${p.ubicacion}</td>
      <td><span class="badge ${getBadgeClass(p.estado)}">${p.estado}</span></td>
      <td>€${Number(p.presupuesto).toLocaleString('es-ES')}</td>
      <td>
        <button class="btn-action" title="Editar" onclick="prepararEdicion(${p.id}, '${escapeQuotes(p.titulo)}', '${escapeQuotes(p.cliente)}', '${escapeQuotes(p.ubicacion)}', '${p.estado}', ${p.presupuesto})">✏️</button>
        <button class="btn-action" title="Eliminar" onclick="eliminarProyecto(${p.id})">🗑️</button>
      </td>
    `;
    tablaBody.appendChild(tr);
  });
}

async function convertirPresupuestoPorApi(presupuestoId, datosConversion) {
  const response = await fetch(`${BUDGET_API_URL}/${presupuestoId}/convertir`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datosConversion)
  });
  const resultado = await leerRespuestaJson(response);
  return { response, resultado };
}

function aplicarExitoConversion() {
  btnConvertirProyecto.disabled = true;
  btnConvertirProyecto.textContent = CONVERSION_BTN_DONE;
  btnEnviar.classList.add('hidden');
}

function restaurarBotonConversion() {
  btnConvertirProyecto.disabled = false;
  btnConvertirProyecto.textContent = CONVERSION_BTN_DEFAULT;
}

async function convertirPresupuestoEnProyecto() {
  limpiarMensajeConversion();

  const datos = obtenerDatosCalculo();
  if (!datos.datosValidos) {
    mostrarMensajeConversion('Primero debe calcular un presupuesto válido antes de convertirlo en proyecto.', 'error');
    return;
  }

  btnConvertirProyecto.disabled = true;
  btnConvertirProyecto.textContent = 'Convirtiendo...';

  try {
    const presupuestoId = await guardarPresupuestoSiHaceFalta();
    await cargarPresupuestos();

    const titulo = generarTituloSugerido(datos.cliente, datos.tipoMural);
    const { response, resultado } = await convertirPresupuestoPorApi(presupuestoId, { titulo });

    if (response.ok) {
      mostrarMensajeConversion((resultado && resultado.message) || 'Presupuesto convertido en proyecto con éxito.', 'success');
      aplicarExitoConversion();
      await Promise.all([cargarProyectos(), cargarPresupuestos()]);
      return;
    }

    if (response.status === 409) {
      mostrarMensajeConversion((resultado && resultado.error) || 'El presupuesto ya fue convertido en proyecto.', 'error');
      aplicarExitoConversion();
      await Promise.all([cargarProyectos(), cargarPresupuestos()]);
      return;
    }

    const mensaje = (resultado && resultado.error) || 'No se pudo convertir el presupuesto en proyecto.';
    mostrarMensajeConversion(mensaje, 'error');
    restaurarBotonConversion();
  } catch (error) {
    const mensaje = error && error.message ? error.message : 'No se pudo completar la conversión. Revise la conexión e inténtelo de nuevo.';
    mostrarMensajeConversion(mensaje, 'error');
    restaurarBotonConversion();
  }
}

function autorrellenarFormularioProyecto() {
  limpiarMensajeConversion();
  limpiarMensajeFormularioProyecto();

  const datos = obtenerDatosCalculo();
  if (!datos.datosValidos) {
    mostrarMensajeConversion('Primero debe calcular un presupuesto válido antes de autorrellenar el formulario.', 'error');
    return;
  }

  proyectoForm.reset();
  proyectoIdInput.value = '';
  tituloInput.value = generarTituloSugerido(datos.cliente, datos.tipoMural);
  clienteInput.value = datos.cliente;
  presupuestoInput.value = String(Number(datos.costeTotal.toFixed(2)));
  estadoSelect.value = 'Planificación';
  ubicacionInput.value = '';

  formTitle.textContent = FORM_TITLE_DESDE_PRESUPUESTO;
  btnSubmit.textContent = FORM_SUBMIT_DESDE_PRESUPUESTO;
  btnCancel.classList.remove('hidden');
  marcarOrigenPresupuestoFormulario();

  if (proyectosSection && typeof proyectosSection.scrollIntoView === 'function') {
    proyectosSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const destinoFoco = ubicacionInput.value.trim() ? tituloInput : ubicacionInput;
  destinoFoco.focus();
  mostrarMensajeConversion('Formulario autorrellenado. Revise la ubicación y confirme la conversión desde el panel de proyectos.', 'success');
}

// 2. CREAR O ACTUALIZAR PROYECTO (CREATE / UPDATE)
async function guardarProyecto(e) {
  e.preventDefault();
  limpiarMensajeFormularioProyecto();

  const id = proyectoIdInput.value;
  const proyectoData = {
    titulo: tituloInput.value.trim(),
    cliente: clienteInput.value.trim(),
    ubicacion: ubicacionInput.value.trim(),
    estado: estadoSelect.value,
    presupuesto: parseFloat(presupuestoInput.value)
  };

  const esEdicion = Boolean(id);

  if (!esEdicion && formularioTieneOrigenPresupuesto()) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Convirtiendo...';
    try {
      const presupuestoId = await guardarPresupuestoSiHaceFalta();
      await cargarPresupuestos();
      const { response, resultado } = await convertirPresupuestoPorApi(presupuestoId, {
        titulo: proyectoData.titulo,
        ubicacion: proyectoData.ubicacion
      });

      if (response.ok) {
        mostrarMensajeFormularioProyecto((resultado && resultado.message) || 'Presupuesto convertido en proyecto con éxito.', 'success');
        mostrarMensajeConversion('El presupuesto se convirtió en proyecto correctamente.', 'success');
        aplicarExitoConversion();
        resetFormulario();
        await Promise.all([cargarProyectos(), cargarPresupuestos()]);
        return;
      }

      if (response.status === 409) {
        mostrarMensajeFormularioProyecto((resultado && resultado.error) || 'El presupuesto ya fue convertido en proyecto.', 'error');
        mostrarMensajeConversion((resultado && resultado.error) || 'El presupuesto ya fue convertido en proyecto.', 'error');
        aplicarExitoConversion();
        await Promise.all([cargarProyectos(), cargarPresupuestos()]);
        return;
      }

      const mensaje = (resultado && resultado.error) || 'No se pudo convertir el presupuesto en proyecto.';
      mostrarMensajeFormularioProyecto(mensaje, 'error');
      return;
    } catch (error) {
      const mensaje = error && error.message ? error.message : 'No se pudo completar la conversión desde el formulario.';
      mostrarMensajeFormularioProyecto(mensaje, 'error');
      return;
    } finally {
      btnSubmit.disabled = false;
      if (formularioTieneOrigenPresupuesto() && !proyectoIdInput.value) {
        btnSubmit.textContent = FORM_SUBMIT_DESDE_PRESUPUESTO;
      } else if (!proyectoIdInput.value) {
        btnSubmit.textContent = FORM_SUBMIT_DEFAULT;
      } else {
        btnSubmit.textContent = 'Actualizar Proyecto';
      }
    }
  }

  const url = esEdicion ? `${API_URL}/${id}` : API_URL;
  const method = esEdicion ? 'PUT' : 'POST';

  try {
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(proyectoData)
    });

    if (response.ok) {
      resetFormulario();
      cargarProyectos();
    } else {
      const errData = await leerRespuestaJson(response);
      mostrarMensajeFormularioProyecto((errData && errData.error) || 'No se pudo guardar el proyecto.', 'error');
    }
  } catch (error) {
    mostrarMensajeFormularioProyecto('Error de conexión al guardar el proyecto.', 'error');
  }
}

// 3. ELIMINAR PROYECTO (DELETE)
async function eliminarProyecto(id) {
  if (!confirm(`¿Estás seguro de eliminar el proyecto con ID ${id}?`)) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      cargarProyectos();
    } else {
      alert('Error al eliminar el proyecto.');
    }
  } catch (error) {
    console.error('Error al eliminar:', error);
  }
}

// Cargar datos en el formulario para editar
window.prepararEdicion = function(id, titulo, cliente, ubicacion, estado, presupuesto) {
  proyectoIdInput.value = id;
  tituloInput.value = titulo;
  clienteInput.value = cliente;
  ubicacionInput.value = ubicacion;
  estadoSelect.value = estado;
  presupuestoInput.value = presupuesto;

  formTitle.textContent = `Editar Proyecto #${id}`;
  btnSubmit.textContent = 'Actualizar Proyecto';
  btnCancel.classList.remove('hidden');
  limpiarOrigenPresupuestoFormulario();
  limpiarMensajeFormularioProyecto();
};

// Resetear el formulario a su estado original
function resetFormulario() {
  proyectoForm.reset();
  proyectoIdInput.value = '';
  formTitle.textContent = FORM_TITLE_DEFAULT;
  btnSubmit.textContent = FORM_SUBMIT_DEFAULT;
  btnCancel.classList.add('hidden');
  limpiarOrigenPresupuestoFormulario();
  limpiarMensajeFormularioProyecto();
}

function limpiarOrigenPresupuestoFormulario() {
  delete proyectoForm.dataset.origenPresupuestoId;
  delete proyectoForm.dataset.origenPresupuestoPendiente;
}

function marcarOrigenPresupuestoFormulario() {
  if (calculatorForm.dataset.presupuestoId) {
    proyectoForm.dataset.origenPresupuestoId = calculatorForm.dataset.presupuestoId;
    delete proyectoForm.dataset.origenPresupuestoPendiente;
  } else {
    proyectoForm.dataset.origenPresupuestoPendiente = 'true';
    delete proyectoForm.dataset.origenPresupuestoId;
  }
}

function formularioTieneOrigenPresupuesto() {
  return Boolean(proyectoForm.dataset.origenPresupuestoId || proyectoForm.dataset.origenPresupuestoPendiente === 'true');
}

function limpiarMensajeFormularioProyecto() {
  const existente = document.getElementById('proyecto-form-feedback');
  if (existente) {
    existente.textContent = '';
    existente.className = 'form-feedback';
    existente.setAttribute('role', 'status');
  }
}

function mostrarMensajeFormularioProyecto(mensaje, tipo) {
  let contenedor = document.getElementById('proyecto-form-feedback');
  if (!contenedor) {
    contenedor = document.createElement('div');
    contenedor.id = 'proyecto-form-feedback';
    contenedor.setAttribute('aria-live', 'polite');
    proyectoForm.appendChild(contenedor);
  }
  contenedor.textContent = mensaje;
  contenedor.className = `form-feedback ${tipo === 'error' ? 'form-feedback-error' : 'form-feedback-success'}`;
  contenedor.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
}

// Helpers
function getBadgeClass(estado) {
  switch (estado) {
    case 'Planificación': return 'badge-planificacion';
    case 'En Progreso': return 'badge-progreso';
    case 'Completado': return 'badge-completado';
    case 'Cancelado': return 'badge-cancelado';
    default: return '';
  }
}

function escapeQuotes(str) {
  return str.replace(/'/g, "\\'");
}

// --- CALCULADORA DE PRESUPUESTO ---
function obtenerEtiquetaTipoMural(tipoMural) {
  const mapa = {
    estandar: 'Estándar',
    complejo: 'Complejo',
    ultra: 'Ultra Complexo'
  };
  return mapa[tipoMural] || tipoMural;
}

function generarTituloSugerido(cliente, tipoMural) {
  const clienteSeguro = cliente && cliente.trim() ? cliente.trim() : 'Cliente sin nombre';
  return `Mural ${obtenerEtiquetaTipoMural(tipoMural)} - ${clienteSeguro}`;
}

function limpiarMensajeConversion() {
  conversionFeedback.textContent = '';
  conversionFeedback.className = 'conversion-feedback';
  delete conversionFeedback.dataset.tipo;
}

function mostrarMensajeConversion(mensaje, tipo) {
  conversionFeedback.textContent = mensaje;
  conversionFeedback.className = `conversion-feedback ${tipo === 'error' ? 'conversion-feedback-error' : 'conversion-feedback-success'}`;
  conversionFeedback.dataset.tipo = tipo;
  conversionFeedback.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
}

function limpiarEstadoConversion() {
  delete calculatorForm.dataset.presupuestoId;
  btnConvertirProyecto.disabled = false;
  btnConvertirProyecto.textContent = CONVERSION_BTN_DEFAULT;
  limpiarMensajeConversion();
}

function mostrarAccionesConversion(costeTotal) {
  conversionActions.classList.remove('hidden');
  conversionImporte.textContent = `€${Number(costeTotal).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function ocultarAccionesConversion() {
  conversionActions.classList.add('hidden');
  conversionImporte.textContent = '-';
}

function obtenerDatosCalculo() {
  const cliente = (calculatorForm.dataset.cliente || '').trim();
  const superficie = parseFloat(calculatorForm.dataset.superficie);
  const altura = parseFloat(calculatorForm.dataset.altura);
  const tipoMural = calculatorForm.dataset.tipoMural || '';
  const costeTotal = parseFloat(calculatorForm.dataset.costeTotal);
  const datosValidos = cliente
    && Number.isFinite(superficie) && superficie > 0
    && Number.isFinite(altura) && altura > 0
    && ['estandar', 'complejo', 'ultra'].includes(tipoMural)
    && Number.isFinite(costeTotal) && costeTotal > 0;
  return { cliente, superficie, altura, tipoMural, costeTotal, datosValidos };
}

function calcularPresupuesto() {
  const cliente = document.getElementById('cliente-calc').value.trim();
  const superficie = parseFloat(document.getElementById('superficie-calc').value);
  const altura = parseFloat(document.getElementById('altura-calc').value);
  const tipoMural = document.getElementById('tipo-mural-calc').value;

  if (!superficie || superficie <= 0) {
    resultadosDiv.innerHTML = '<p class="calculator-error">Error: la superficie debe ser mayor a 0.</p>';
    ocultarAccionesConversion();
    limpiarEstadoConversion();
    btnEnviar.classList.add('hidden');
    return;
  }
  if (!altura || altura <= 0) {
    resultadosDiv.innerHTML = '<p class="calculator-error">Error: la altura debe ser mayor a 0.</p>';
    ocultarAccionesConversion();
    limpiarEstadoConversion();
    btnEnviar.classList.add('hidden');
    return;
  }
  if (!cliente) {
    resultadosDiv.innerHTML = '<p class="calculator-error">Error: el cliente es obligatorio para calcular el presupuesto.</p>';
    ocultarAccionesConversion();
    limpiarEstadoConversion();
    btnEnviar.classList.add('hidden');
    return;
  }

  const preciosBase = {
    estandar: 150,
    complejo: 220,
    ultra: 300
  };

  const factorAltura = 1 + (altura / 100);
  const precioBase = preciosBase[tipoMural];
  const costePorM2 = precioBase * factorAltura;
  const costeTotal = superficie * costePorM2;
  const dronesNecesarios = Math.ceil(superficie / 50);
  const tiempoHoras = Math.ceil((superficie / 10) * (1 + altura / 50));

  resultadosDiv.innerHTML = `
    <div class="result-item">
      <span>Coste total estimado:</span>
      <strong>€${costeTotal.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
    </div>
    <div class="result-item">
      <span>Drones necesarios:</span>
      <strong>${dronesNecesarios}</strong>
    </div>
    <div class="result-item">
      <span>Tiempo estimado de pintado:</span>
      <strong>${tiempoHoras} horas</strong>
    </div>
    <div class="result-item">
      <span>Tipo de mural:</span>
      <strong>${obtenerEtiquetaTipoMural(tipoMural)}</strong>
    </div>
  `;

  calculatorForm.dataset.costeTotal = String(costeTotal);
  calculatorForm.dataset.superficie = String(superficie);
  calculatorForm.dataset.altura = String(altura);
  calculatorForm.dataset.tipoMural = tipoMural;
  calculatorForm.dataset.cliente = cliente;
  delete calculatorForm.dataset.presupuestoId;

  btnEnviar.classList.remove('hidden');
  btnConvertirProyecto.disabled = false;
  btnConvertirProyecto.textContent = CONVERSION_BTN_DEFAULT;
  mostrarAccionesConversion(costeTotal);
  limpiarMensajeConversion();
}

async function leerRespuestaJson(response) {
  const texto = await response.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch (error) {
    return null;
  }
}

function obtenerFechaMadrid() {
  const ahora = new Date();
  const year = ahora.getFullYear();
  const month = String(ahora.getMonth() + 1).padStart(2, '0');
  const day = String(ahora.getDate()).padStart(2, '0');
  const hour = String(ahora.getHours()).padStart(2, '0');
  const minute = String(ahora.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

function construirDatosPresupuesto(datos) {
  return {
    cliente: datos.cliente || 'Sin cliente',
    superficie_m2: datos.superficie,
    altura_m: datos.altura,
    tipo_mural: datos.tipoMural,
    fecha_estimada: obtenerFechaMadrid(),
    coste_total: datos.costeTotal
  };
}

async function guardarPresupuestoSiHaceFalta() {
  if (calculatorForm.dataset.presupuestoId) {
    return calculatorForm.dataset.presupuestoId;
  }

  const datos = obtenerDatosCalculo();
  if (!datos.datosValidos) {
    throw new Error('No hay un cálculo válido para guardar el presupuesto.');
  }

  const response = await fetch(BUDGET_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(construirDatosPresupuesto(datos))
  });
  const resultado = await leerRespuestaJson(response);

  if (!response.ok) {
    const mensaje = (resultado && resultado.error) || 'No se pudo guardar el presupuesto.';
    const error = new Error(mensaje);
    error.status = response.status;
    throw error;
  }

  const id = resultado && resultado.data && resultado.data.id;
  if (!id) {
    throw new Error('La respuesta del servidor no incluyó el identificador del presupuesto.');
  }
  calculatorForm.dataset.presupuestoId = String(id);
  return String(id);
}

async function enviarCalculadora(e) {
  e.preventDefault();
  if (calculatorForm.dataset.enviando === 'true') return;
  limpiarMensajeConversion();

  const datos = obtenerDatosCalculo();
  if (!datos.datosValidos) {
    mostrarMensajeConversion('Primero debe calcular un presupuesto válido antes de guardarlo.', 'error');
    return;
  }

  calculatorForm.dataset.enviando = 'true';
  btnEnviar.disabled = true;
  try {
    const id = await guardarPresupuestoSiHaceFalta();
    mostrarMensajeConversion(`Presupuesto guardado con éxito. ID: ${id}. Ya puede convertirlo en proyecto.`, 'success');
    btnEnviar.classList.add('hidden');
    mostrarAccionesConversion(datos.costeTotal);
    await cargarPresupuestos();
  } catch (error) {
    const mensaje = error && error.message ? error.message : 'Error al guardar el presupuesto.';
    mostrarMensajeConversion(mensaje, 'error');
  } finally {
    delete calculatorForm.dataset.enviando;
    btnEnviar.disabled = false;
  }
}

async function cargarPresupuestos() {
  try {
    const response = await fetch(BUDGET_API_URL);
    const result = await leerRespuestaJson(response);
    if (!response.ok) {
      throw new Error((result && result.error) || 'No se pudieron cargar los presupuestos.');
    }
    renderTablaPresupuestos(result ? result.data : []);
  } catch (error) {
    console.error('Error al cargar presupuestos:', error);
  }
}

function renderTablaPresupuestos(presupuestos) {
  if (!tablaPresupuestosBody) return;

  tablaPresupuestosBody.innerHTML = '';

  if (!presupuestos || presupuestos.length === 0) {
    tablaPresupuestosBody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No hay presupuestos registrados aún.</td></tr>`;
    return;
  }

  presupuestos.forEach((p) => {
    const tr = document.createElement('tr');
    const estado = p.estado || 'Pendiente';
    const claseEstado = estado === 'Aceptado' ? 'badge-completado' : 'badge-planificacion';
    tr.innerHTML = `
      <td>#${p.id}</td>
      <td>${p.cliente}</td>
      <td>${Number(p.superficie_m2).toLocaleString('es-ES')} m²</td>
      <td>${Number(p.altura_m)} m</td>
      <td>${obtenerEtiquetaTipoMural(p.tipo_mural)}</td>
      <td>€${Number(p.coste_total).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td><span class="badge ${claseEstado}">${estado}</span></td>
    `;
    tablaPresupuestosBody.appendChild(tr);
  });
}