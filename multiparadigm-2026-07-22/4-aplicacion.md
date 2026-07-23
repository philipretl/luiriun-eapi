## 4. Aplicación de la técnica

Para cada hallazgo de las Fases 2–3, la asignación de paradigma con **trazabilidad explícita**
*criterio → decisión* (Tabla 4.1 de `referencia/01-criterios-decision.md`), el mecanismo M1–M6 que
invoca la refactorización y los estereotipos del perfil UML (`referencia/02-perfil-uml.md`) que
anotan el resultado. El **modo** (autónomo/guiado) se fija según `agent.md` §4.

| # | Hallazgo | Criterio (Tabla 4.1) | Mecanismo | Estereotipo(s) UML | Modo |
|---|---|---|---|---|---|
| P1 | `FactusRequestBuilder` (clase por-instancia imperativa) → pipeline puro `Invoice → FactusBillRequest` | 1.2 (transformación pipeline) · 2.2 (nuevas operaciones por composición) | **M4** (función como valor; pipeline) | `«module»`, `«pure»` | **autónoma** |
| P2 | `IssueResult` (cascada de setters, valor mutable) → objeto de valor inmutable | 1.1 (valor sin identidad → inmutable) | M4 | `«ValueObject»`, `{immutable}` | **autónoma** |
| P3 | `FactusResponseReader` (clase por-instancia) → función pura `readFactusResponse(response)` | 1.2 (transformación) | **M4** | `«module»`, `«pure»` | **autónoma** |
| P4 | Regla R1 (defaults DIAN dispersos) → función/tabla pura `applyDianDefaults` | 3.1 (regla pura separada de la mecánica) · 1.2 | M4 | `«pure»` | **autónoma** |
| P5 | `IInvoiceObserver` (interfaz de un método + `name`) → observer como HOF `NamedReaction` (conserva `name`) | 2.1 (comportamiento **puntual** → lambda) | M4 (Strategy→lambda) | firma `(Event) -> Promise<void>`, `«lambda»` (secuencia) | **guiada** ✅ resuelta (conservar `name`) |
| P6 | Expression Problem en `IInvoiceProvider`: **ambos** ejes crecen (tipos = proveedores **y** operaciones) → reformular el contrato con **álgebra de objetos / tagless final** | 2.2 (nuevos tipos **y** operaciones simultáneos → **híbrido**; Expression Problem) | **M1** (los proveedores son un *álgebra* de capacidades; las operaciones, funciones que la interpretan) | `«algebra»`, `«module»` | **guiada** ✅ resuelta (las operaciones **sí** proliferarán) |

### Decisiones que NO se toman (paradigma correcto por dominio)

- **`InvoiceProviderContext` / Strategy** → se mantiene OO. La estrategia inyectada es **compleja y
  con estado** (HTTP, auth, caché de rango): Criterio 2.1 favorece OO explícitamente. No se
  reemplaza por lambdas.
- **`Invoice` (entidad)** → se mantiene OO. Tiene identidad y ciclo de vida (`setNumberingRange`):
  Criterio 1.1. Solo se propone (opcional, dentro de P2) un método puro `withNumberingRange` como
  alternativa inmutable al setter, sin retirar la naturaleza de entidad.
- **`Observer` como grafo reactivo (signals, M5)** → **no procede**. El catálogo #5 sugiere *signals*,
  pero el fan-out es síncrono a 1–2 observers sin grafo de dependencias declarativas; introducir
  *reactive streams* añadiría maquinaria sin necesidad del dominio (delta honesto negativo). Solo se
  propone el aligeramiento a HOF (P5).
- **Reintentos / cola (BullMQ)** → OO/infraestructura; fuera del alcance de la técnica.

### Notas de trazabilidad

Cada propuesta de la Fase 5 cita **exactamente** el criterio de esta tabla. Una propuesta sin
criterio citado se rechaza por protocolo (no por juicio).

**Actualización tras auditoría (2026-07-23):** el desarrollador resolvió las dos preguntas abiertas:
(1) **P5** → conservar `name` (se adopta `NamedReaction`); (2) **P6** → las **operaciones** del
contrato **sí** proliferarán. Esto reabre P6: con **ambos** ejes del Expression Problem abiertos, la
Tabla 4.1 indica el enfoque **híbrido (álgebra de objetos / tagless final, M1)**. La conclusión previa
de «mantener OO puro» ya no es el óptimo y se sustituye por la reformulación de P6. Ver Fase 5 §P6 y
la revisión de δ₂ en la Fase 6.
