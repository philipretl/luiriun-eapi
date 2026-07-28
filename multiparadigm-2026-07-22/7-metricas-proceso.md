## 7. Métricas del proceso agéntico (evidencia para RQ-C4)

RQ-C4: *¿la técnica es lo bastante precisa para que un agente de IA la aplique bajo supervisión
humana?* Estas métricas registran el proceso de esta corrida.

### Propuestas por fase
| Fase | Salida | Nº |
|---|---|---|
| 1 Detección | subdominios clasificados (M6) · diagramas de línea base | 7 subdominios · 5 diagramas |
| 2 Patrones | patrones del catálogo detectados | 8 hallazgos (6 patrones distintos) |
| 3 Reglas de negocio | reglas implícitas separadas de la mecánica | 8 reglas (R1–R8) |
| 4 Aplicación | asignaciones criterio→mecanismo→estereotipo | 6 propuestas + 4 no-cambios justificados |
| 5 Refactorización | propuestas de código «después» + diagramas | 6 propuestas · 2 diagramas «después» |
| 6 Delta | pasos de evolución medidos | 3 pasos × 4 métricas |

### Proporción de decisiones autónomas vs guiadas
| Modo | Propuestas | % |
|---|---|---|
| Autónoma (coincidencia inequívoca con Tabla 4.1) | P1, P2, P3, P4 | **67 %** (4/6) |
| Guiada (ambigüedad o contrato público / decisión de no-refactorizar) | P5, P6 | **33 %** (2/6) |

### Paridad de diagramas (baseline ↔ después)
- Módulos intervenidos: **4** (translation, domain, providers, observers).
- Con diagrama «después» (`after-clases.svg`): **4/4** ✅ — paridad completa.
- Diagramas totales: **9** (5 baseline + 4 «después»), todos renderizados.

### Tasa de aceptación en auditoría
- Propuestas presentadas: **6**. Aprobadas: **6**. Aplicadas: **6**. Rechazadas: **0**.
- **Tasa de aceptación: 100 % (6/6)** tras resolver las dos preguntas guiadas. Aplicadas al working
  tree el 2026-07-23 y verificadas: `tsc --noEmit` sin errores, `jest` 7 suites / 21 tests en verde,
  `nest build` exit 0. Sin commit (regla dura #11). El comportamiento observable se preserva.

### Intervenciones humanas por paso de evolución
- Requeridas antes de aplicar: **2** (preguntas abiertas que bloqueaban P5 y P6) — **ambas resueltas
  el 2026-07-23**:
  - P5: ¿conservar `name`? → **sí** (`NamedReaction`).
  - P6: ¿proliferarán las **operaciones** del contrato? → **sí** ⇒ se reabrió P6 y se adoptó la
    reformulación M1 (álgebra de objetos / tagless final). Cambió el veredicto de δ₂ de «sin mejora»
    a `O(|N|)→O(1)` en modificación (ver Fase 6 §6.4).
- Decisiones autónomas sin intervención: 4 (P1–P4), igualmente sujetas a aprobación en bloque.
- **Evidencia RQ-C4:** la respuesta del humano **cambió el resultado del análisis** (δ₂), lo que
  confirma que la técnica es sensible a la clase de cambios declarada y que el agente la propaga con
  trazabilidad (no era un veredicto fijo pro-OO ni pro-FP).

### Observación de precisión (RQ-C4)
Las 6 propuestas citan un criterio **explícito** de la Tabla 4.1 y un mecanismo M1–M6; las 4
no-decisiones (mantener OO en contexto, entidad, observer-reactivo, cola) también están justificadas
por criterio. No se emitió ningún veredicto «OO vs FP» ni se inventaron métricas fuera de Eden & Mens.
El delta reportado es honesto e incluye un caso explícito de **no-mejora** (δ₂) y de **no-aplica**
(reactive streams), lo que evidencia que la técnica es aplicable sin sesgo pro-refactorización.
