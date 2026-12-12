# Cierre OpenSpec — convertir-presupuesto-proyecto

- Fecha: 2026-12-12
- Orquestador: `orquestador` (sesión actual)
- Cambio: `convertir-presupuesto-proyecto`

## Fases ejecutadas

### Fase 4 — Verificación (delegada a `@qa-auditor`)
- Se delegó auditoría QA sobre `openspec/changes/convertir-presupuesto-proyecto/{proposal,spec,design,tasks}.md`, `backend/index.js`, `frontend/index.html`, `frontend/app.js`, `frontend/styles.css`, `AGENTS.md` y skills `api-validator`, `aerograff-brand`, `responsive-auditor`.
- Resultado QA: **PASS CON OBSERVACIONES** (sin bloqueantes de seguridad/contrato detectados en revisión estática).
- Evidencia QA: `evidencias/qa-auditor/convertir-presupuesto-proyecto.md`.

Comandos/evidencias reportados por QA:
- `node --check backend/index.js` → OK
- `node --check frontend/app.js` → OK
- `openspec validate convertir-presupuesto-proyecto --strict` → válido
- Búsquedas estáticas: sin uso de `.env` (solo `process.env.PORT`), SQL parametrizado con `?`, sin estilos inline nuevos en HTML.

### Fase 5 — Archivo
- Se actualizaron `openspec/specs/` con los deltas del cambio:
  - `openspec/specs/presupuestos/convertir-proyecto/spec.md`
  - `openspec/specs/ui/convertir-presupuesto-proyecto/spec.md`
- Se archivó el cambio en:
  - `openspec/changes/archive/2026-12-12-convertir-presupuesto-proyecto/`

## Estado de tareas (tasks.md)
Actualizadas por conciliación con evidencia QA/código:
- Marcadas `[x]`: 1.1–1.6, 1.7, 1.8, 2.1–2.6, 2.7, 2.8, 3.1, 3.5.
- Pendientes `[ ]` (requieren evidencia runtime/manual):
  - 3.2 Matriz `curl` E2E (400/400/404/201/409) contra servidor en ejecución.
  - 3.3 Prueba manual navegador (flujo directo, autorrelleno, guardado asistido, sin duplicados, refresco tablas).
  - 3.4 Auditoría visual/manual responsive + accesibilidad (360/768/escritorio).

## Observaciones remanentes (no bloqueantes)
1. **Media (UX):** al recalcular presupuesto se limpia `dataset.presupuestoId` pero no se limpian marcas de origen del formulario (`origenPresupuestoId`/`origenPresupuestoPendiente`); puede causar conversión inesperada si se había autorrellenado antes. Recomendación: limpiar origen al recalcular o invalidar modo asistido.
2. **Baja (preexistente):** render de tablas con `innerHTML` (patrón heredado). Los mensajes nuevos cumplen DOM seguro (`textContent`).
3. Falta evidencia E2E/manual para cierre QA estricto (3.2–3.4).

## Archivos tocados en este cierre (orquestación)
- `openspec/changes/convertir-presupuesto-proyecto/tasks.md` (actualización de checks por evidencia QA; luego archivado)
- `openspec/specs/presupuestos/convertir-proyecto/spec.md` (nuevo, copiado desde delta)
- `openspec/specs/ui/convertir-presupuesto-proyecto/spec.md` (nuevo, copiado desde delta)
- `openspec/changes/archive/2026-12-12-convertir-presupuesto-proyecto/` (archivo completo movido)
- `evidencias/orquestador/convertir-presupuesto-proyecto-cierre.md` (esta evidencia)

## Archivos de implementación ya presentes (no modificados por el orquestador)
- `backend/index.js`
- `frontend/index.html`
- `frontend/app.js`
- `frontend/styles.css`
- `evidencias/dev-backend/convertir-presupuesto-proyecto.md`
- `evidencias/dev-frontend/convertir-presupuesto-proyecto.md`
- `evidencias/arquitecto-openspec/convertir-presupuesto-proyecto.md`
- `evidencias/qa-auditor/convertir-presupuesto-proyecto.md`
