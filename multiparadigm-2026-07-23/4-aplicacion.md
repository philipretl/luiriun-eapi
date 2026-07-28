# 4. Aplicación de la técnica

Trazabilidad *hallazgo → criterio → mecanismo → estereotipo → modo* para cada
pieza de la nota crédito.

| Hallazgo | Criterio (Tabla 4.1) | Mecanismo (M1–M6) | Estereotipo(s) UML | Modo |
|---|---|---|---|---|
| Añadir la **operación** `issueCreditNote` sobre el álgebra existente | «Nuevas operaciones frecuentes» → Funcional/HOF; y «tipos **y** operaciones» → Híbrido tagless final (Criterio 2.2) | **M1** | `<<pure>>` (orquestación); `<<algebra>>` sobre la interfaz | autónoma |
| Extender el vocabulario primitivo del álgebra (`creditNotePath`, `toCreditNoteRequest`, `fromCreditNoteResponse`) | Límites arquitectónicos: contrato OO (Criterio 3.1) | **M1** | (métodos de la `<<algebra>>`) | **guiada** (toca contrato público) |
| Entidad **`CreditNote`** (identidad, ciclo de vida, reúsa VOs) | Identidad vs. valor → OO (Criterio 1.1); reuso → modularidad (Criterio 3.1) | M6 (asignación) | entidad OO | autónoma |
| VO **`CreditNoteResult`** inmutable | Valor sin identidad → Funcional/inmutable (Criterio 1.1) | M4 | `<<ValueObject>>` `{immutable}` | autónoma |
| **`buildFactusCreditNoteRequest`** / **`readFactusCreditNoteResponse`** puros | Transformación tipo pipeline (Criterio 1.2) | **M4** | `<<pure>>` `<<module>>` | autónoma |
| Extraer **`factus-sections.ts`** (secciones puras compartidas) | Modularidad por composición (Criterio 3.1 / 2.2) | M4 | `<<pure>>` `<<module>>` | autónoma |
| Defaults DIAN de nota crédito (`applyCreditNoteDefaults`) | Comportamiento parametrizable simple → Funcional (Criterio 2.1) | M4 | `<<pure>>` | autónoma |
| Rango de numeración propio (`resolveCreditNoteRangeId`, caché TTL) | Estrategia con estado → OO (Criterio 2.1) | M6 | (método privado con estado) | autónoma |
| Pipeline asíncrono `credit-notes/` (controller·service·repo·processor) | Límites arquitectónicos → OO (Criterio 3.1) | M6 | interfaces / DI | **guiada** (nuevo modelo Prisma + cola) |
| **Reutilizar** Observer (`InvoiceEventsSubject`) y Callback (`@Global`) | Propagar cambios sin acoplar (Observer, M5) | M5 | (subject + `InvoiceReaction` HOF) | autónoma |

**Decisiones guiadas (resueltas por el desarrollador):**

- **G1 — extensión del contrato del álgebra.** Se aprobó añadir las 3 primitivas
  de nota crédito a `ProviderCapabilities` (siguiendo la forma ya establecida para
  factura: ruta + `toRequest` + `fromResponse`).
- **G2 — alcance del cableado.** El desarrollador eligió **pipeline asíncrono
  completo** (modelo Prisma + cola BullMQ + processor + persistencia + eventos +
  callbacks), replicando el flujo de facturas.
