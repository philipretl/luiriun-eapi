## 7. Métricas del proceso agéntico (evidencia RQ-C4)

- **Propuestas por fase:** Fase 4/5 → 6 propuestas (P1–P6, ver `tasks.md`).
- **Decisiones autónomas vs guiadas:** 4 autónomas / 2 guiadas en el diseño; además 4 **decisiones guiadas macro** (G1–G4) resueltas con el desarrollador antes de aplicar.
- **Tasa de aceptación en auditoría:** 6/6 propuestas aprobadas (100%).
- **Intervenciones humanas por paso de evolución:** δ2 (nuevo proveedor) concentró las 4 preguntas guiadas (auth, numeración, mapeo, montos); δ1 y δ3 no requirieron intervención (autónomas por criterio inequívoco).

### Verificación de preservación de comportamiento
- `npx nest build` → OK · `npx jest` → **27/27** (22 previos sin cambios) · `eslint` → limpio.
- Pendiente operativo (no de diseño): aplicar la tabla `matias_consecutives` con la DB arriba (`pnpm prisma db push`).

### Paridad de diagramas
- **1/1** módulos intervenidos con «después», `.mmd` **y** `.svg` renderizados (baseline + after) con mermaid-cli. Paridad completa (regla dura #12 / §5.5).
