# Evidencia orquestador - mejora-responsive-filtros

## Solicitud
Implementar mejora significativa `mejora-responsive-filtros` con 5 fases OpenSpec:
1. Buscador/filtro en tiempo real en tabla "Murales Registrados" (texto por título/cliente/ubicación + selector estado Todos/Planificación/En Progreso/Completado + contador resultados visibles).
2. Corrección completa responsive móvil (<768px) para cabecera, panel de control, tabla (scroll horizontal limpio/adaptación sin desbordes) y calculadora de presupuestos.

## Coordinación
- Fase 1-2: delegado a `arquitecto-openspec` (exploración + artefactos OpenSpec).
- Fase 3: delegado a `dev-frontend` (skills aerograff-brand, responsive-auditor).
- Fase 4: delegado a `qa-auditor` (sintaxis, tareas, cumplimiento AGENTS/skills).
- Fase 5: archivo/actualización specs por orquestador tras QA OK.

## Restricciones recordadas
- No leer/abrir/copiar `.env` ni `.env.*` ni exponer secretos.
- No implementar sin artefactos OpenSpec previos.
- Mantener HTML/CSS/JS vanilla, identidad AeroGraff, SQL parametrizado (no aplica backend en este cambio).

## Estado
- Inicio: en curso.
