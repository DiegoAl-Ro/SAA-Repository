# AGENTS.md — AeroGraff AI (`aerograf-web`)

## 1. Descripción y objetivos
AeroGraff AI es una plataforma web B2B para la gestión de proyectos de murales urbanos ejecutados con drones autónomos. Sus objetivos son:
- Presentar la propuesta de valor corporativa (muralismo de precisión, planificación por IA, publicidad efímera/sostenible) a ayuntamientos, agencias y grandes marcas.
- Gestionar proyectos de murales (CRUD) con estado, cliente, ubicación y presupuesto.
- Calcular y registrar presupuestos B2B estimados según superficie, altura, tipo de mural y fecha.
- Mantener una operación segura, trazable y coherente con la identidad de marca y la arquitectura del repositorio.

## 2. Arquitectura y tecnologías
- **Frontend:** HTML5, CSS3 y JavaScript vanilla (sin frameworks). Servido como estático (Nginx en contenedor). Archivos clave: `frontend/index.html`, `frontend/styles.css`, `frontend/app.js`.
- **Backend:** Node.js + Express (API REST). Punto de entrada: `backend/index.js`.
- **Base de datos:** SQLite embebida en `backend/aerograff.db`.
  - Tabla `proyectos`: `id`, `titulo`, `cliente`, `ubicacion`, `estado` (`Planificación|En Progreso|Completado|Cancelado`), `presupuesto`, `creado_en`.
  - Tabla `presupuestos`: `id`, `cliente`, `superficie_m2`, `altura_m`, `tipo_mural`, `fecha_estimada`, `coste_total`.
- **Contenerización:** Docker + Docker Compose (`docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`); frontend servido por Nginx.
- **Despliegue:** Render (despliegue del servicio web/contenedores). Scripts locales de arranque: `start.sh` / `start.bat`.

## 3. Estructura de directorios real
```text
aerograf-web/
├── AGENTS.md
├── README.md
├── PROMPTS.md
├── docker-compose.yml
├── opencode.json
├── start.sh / start.bat
├── backend/
│   ├── index.js              # API Express + SQLite (proyectos/presupuestos)
│   ├── aerograff.db          # Base de datos SQLite
│   ├── package.json
│   └── Dockerfile
├── frontend/
│   ├── index.html            # Landing + panel CRUD + calculadora
│   ├── styles.css            # Estilos, variables de tema y responsive
│   ├── app.js                # Lógica cliente y consumo de API
│   ├── logo.png
│   └── Dockerfile
├── openspec/
│   ├── config.yaml
│   ├── specs/                # Especificaciones consolidadas
│   └── changes/              # Cambios propuestos/archivados (OpenSpec)
├── .opencode/
│   ├── agents/               # Agentes del proyecto (orquestador + subagentes)
│   ├── skills/               # aerograff-brand, api-validator, responsive-auditor
│   └── plugins/              # env-guard, bash-auditor, session-logger
└── evidencias/
    ├── orquestador/
    ├── arquitecto-openspec/
    ├── dev-frontend/
    ├── dev-backend/
    └── qa-auditor/
```

## 4. Normas de programación y diseño
- **Identidad visual (skill `aerograff-brand`):** estética oscura/neón profesional coherente. Usar variables CSS de `frontend/styles.css` (p. ej. `--bg-dark`, `--bg-card`, `--accent-cyan`, `--accent-magenta`, `--text-main`), evitar estilos en línea, HTML semántico (`section`, `article`, `header`, `label` asociado a inputs) y tono B2B en español.
- **Responsive y accesibilidad (skill `responsive-auditor`):** layouts con Flexbox/Grid y unidades relativas (`rem`, `%`, `clamp()`), sin desbordes horizontales en 360px; contraste suficiente, atributos `alt` cuando aplique y navegación por teclado funcional.
- **Backend seguro (skill `api-validator`):** consultas SQL **siempre** parametrizadas con `?` (nunca concatenar input). Validar tipos/rangos y campos obligatorios antes de tocar la BD. Respuestas JSON claras en español con códigos HTTP adecuados (`200`, `201`, `400`, `404`, `500`).
- **Convenciones de código:** mantener JavaScript vanilla y estilo existente; no añadir dependencias innecesarias; no añadir comentarios salvo que se pidan; no exponer secretos.
- **Prohibición absoluta:** NUNCA leer, abrir, copiar, imprimir ni usar archivos `.env` ni sus valores (ni `.env.*`). Si hace falta configuración, usar variables de entorno documentadas o valores ya soportados (`process.env.PORT`).

## 5. Flujo obligatorio de trabajo (OpenSpec)
Ninguna funcionalidad se programa sin pasar antes por las 5 fases de OpenSpec, en orden:

1. **Exploración:** entender el pedido, revisar código y restricciones (AGENTS.md, skills, specs existentes). Identificar impacto real.
2. **Propuesta:** crear `openspec/changes/<nombre-cambio>/proposal.md` con objetivo, alcance, fuera de alcance e impacto.
3. **Especificación/Diseño técnico:** crear `design.md`, `spec.md` (requisitos verificables) y `tasks.md` (tareas pequeñas y comprobables) en la misma carpeta del cambio.
4. **Implementación:** ejecutar las tareas de `tasks.md` respetando AGENTS.md y skills aplicables; marcar tareas completadas solo cuando estén hechas.
5. **Verificación y Archivo:** validar (sintaxis/pruebas/manual), auditar cumplimiento de skills y AGENTS.md, registrar evidencias en `evidencias/<agente>/` y dejar el cambio listo para archivo en `openspec/changes/archive/` cuando corresponda.

Reglas: no saltar fases; no implementar sin artefactos OpenSpec previos; los subagentes trabajan dentro de su especialidad y el orquestador coordina y valida.
