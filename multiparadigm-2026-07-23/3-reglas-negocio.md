# 3. Reglas de negocio implícitas

Reglas del dominio DIAN/Factus que la nota crédito introduce o comparte, y cómo
se separan de la mecánica.

| # | Regla (lenguaje natural) | Ubicación (propuesta) | Mezcla con mecánica | Paradigma sugerido | Por qué |
|---|---|---|---|---|---|
| R2.1 | Una nota crédito **corrige** una factura: lleva un `correction_concept_code` (motivo DIAN) obligatorio | `credit-note.entity.ts` (campo) + DTO (`@IsNotEmpty`) | baja | Entidad **OO** (Criterio 1.1) | Es dato con identidad del documento; se valida en el borde (DTO) y se transporta en la entidad |
| R2.2 | `customization_id` por defecto **"20"** (nota crédito con referencia a factura electrónica) | `applyCreditNoteDefaults` (pura) | baja | **FP** pura (M4) | Valor por defecto aislado del armado de secciones, como `applyDianDefaults` para factura |
| R2.3 | Si no se envían datos de cliente, Factus **toma los de la factura** referenciada (`bill_number`) | `credit-note.entity.ts` (`customer?`) + builder (omite `customer`) | baja | **FP/OO** | La opcionalidad se modela en la entidad; el builder decide omitir la sección |
| R2.4 | La nota crédito usa un **rango de numeración propio**, distinto al de «Factura de Venta» | `resolveCreditNoteRangeId()` en `factus.provider.ts` | media | **OO** (prerequisito de emisión con caché/estado) | Requiere I/O + caché con TTL; vive en el álgebra-instancia, no en la función pura |
| R1 | Medio de pago por defecto: contado/efectivo (`payment_form 1`, `method 10`) | `buildPaymentDetails` (reutilizada) | baja | **FP** pura | Ya existente; **compartida** por factura y nota crédito |
| R2.5 | Idempotencia por `x-idempotency-key` (o `tenantId:referenceCode`) | `credit-note.service.ts` | media | **OO** (frontera de orquestación) | Igual que la factura; evita doble emisión ante reintentos |
| R2.6 | Reintentos con backoff exponencial; en el último intento marca `FAILED` | `credit-note-issue.processor.ts` | media | **OO** (máquina de estados del job) | Orquestación con estado del job (BullMQ) |

**Conclusión de fase.** Las reglas **puras** (R2.2, R2.3, R1) se aíslan en
funciones (`applyCreditNoteDefaults`, secciones compartidas). Las reglas con
**estado/IO** (R2.4, R2.5, R2.6) viven en la frontera OO (provider, service,
processor). Ninguna regla queda mezclada con el mapeo dato→dato.
