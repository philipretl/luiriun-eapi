# 2. Patrones detectados

Inventario sobre la base vigente, con la tensión que la nota crédito activa.

| # | Patrón (catálogo) | Ubicación | Forma actual | Tensión (Expression Problem, etc.) | Mec. |
|---|---|---|---|---|---|
| 16 | **Tagless Final / Object Algebra** | `provider.interface.ts` (`ProviderCapabilities`) + `provider.operations.ts` | Híbrida: interfaz de primitivas + operaciones como funciones que la interpretan | **Expression Problem (eje operaciones):** añadir `issueCreditNote` debe ser O(1) sin tocar `issueInvoice` ni proveedores existentes | M1 |
| 1 | **Strategy / Context** | `provider.context.ts` (`InvoiceProviderContext.resolve`) | HOF-friendly: selecciona el álgebra-instancia por clave | Ninguna nueva; el context resuelve también la nota crédito sin cambios | M4 |
| 11 | **Object Algebra (instancia)** | `factus.provider.ts` | `FactusProvider` como álgebra-instancia concreta | Debe crecer con las 3 primitivas de nota crédito (aditivo, O(1) por proveedor) | M1 |
| 3 | **Iterator → pipeline** | `factus-request.builder.ts` (`.map`) | Pipeline puro por composición | Reuso: las secciones cliente/ítems/pagos sirven igual a la nota crédito | M4 |
| 8 | **Almost Compositional** | `*builder`, `*reader` | Transformación tipada pura dato→dato | El builder/reader de nota crédito repite la forma; se comparten secciones | M4 |
| 5 | **Observer** (reformulado con HOF) | `invoice-events.subject.ts` + `invoice-observer.interface.ts` | Subject OO + reacciones `InvoiceReaction` (HOF) | Reutilizable: el evento «procesado» es genérico; la nota crédito lo emite igual | M5/M4 |
| 1.1 | **ValueObject inmutable** | `issue-result.ts` (`Object.freeze`) | VO por valor, sin identidad | La nota crédito necesita su VO análogo (`CreditNoteResult`, con `cude`) | — |

**Conclusión de fase.** El patrón dominante (16, tagless final) es exactamente el
mecanismo que la nota crédito ejercita. La corrida `2026-07-22` lo introdujo
*declarando* que las operaciones proliferarían; esta corrida es la comprobación:
la operación nueva se añade componiendo el vocabulario primitivo existente.
