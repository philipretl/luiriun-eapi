# 7. Métricas del proceso agéntico (RQ-C4)

- **Propuestas por fase:** Fase 2 → 7 patrones inventariados; Fase 4 → 10
  hallazgos con criterio+mecanismo; Fase 5 → 1 propuesta compuesta (P1) con ~14
  archivos.
- **Decisiones autónomas vs guiadas:** 8 autónomas · 2 guiadas (G1 extensión del
  contrato del álgebra; G2 alcance del cableado). Ambas guiadas **resueltas** por
  el desarrollador antes de aplicar.
- **Tasa de aceptación en auditoría:** **7/7 propuestas aprobadas y aplicadas**
  (2026-07-23). Verificación de preservación de comportamiento: `pnpm test`
  **21/21** verdes; `build` y `lint:check` limpios.
- **Intervenciones humanas por paso de evolución:** δ₁ → 1 (G1, contrato del
  álgebra); cableado → 1 (G2, alcance). δ₂/δ₃ → 0 (autónomas).
- **Paridad de diagramas:** **4/4** módulos intervenidos con `baseline` **y**
  `after` (providers, domain, translation, pipeline). Render SVG: 8/8 ✅.

## Nota metodológica

Esta corrida operó en modo **componentes nuevos** (guía §5), no en rediseño: la
línea base ya era multiparadigma. El valor para RQ-C4 es mostrar que el agente
aplica la técnica de forma **precisa y trazable** también al **extender** un
diseño existente, respetando la auditoría universal (el agente revirtió un intento
de aplicar código sin aprobación y reencauzó la entrega a este directorio de
propuesta).
