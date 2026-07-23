# 5. Propuesta de refactorización

> **Estado: PROPUESTA — no aplicada al working tree.** Todo el código de esta
> sección es el «después» propuesto. Se aplica solo tras aprobación (auditoría
> universal, `agent.md` §4). Los archivos nuevos van bajo `src/`; los archivos
> existentes se editan de forma **aditiva** (no se modifica la lógica de la
> factura).

## 5.1 Diff conceptual (antes → después, por módulo)

**`providers/` (álgebra + operaciones)** — *aditivo*
- `provider.interface.ts`: +`creditNotePath`, +`toCreditNoteRequest`, +`fromCreditNoteResponse`.
- `provider.operations.ts`: +`issueCreditNote(cap, cn)` (compone `post` + primitivas nuevas). `issueInvoice` **intacto**.

**`providers/domain/`** — *aditivo*
- +`credit-note.entity.ts` (`CreditNote`, reúsa `Customer`/`InvoiceItem`/`PaymentDetail`/`Tax`).
- +`credit-note-result.ts` (`CreditNoteResult`, `{immutable}`).

**`providers/factus/`** — *aditivo + una extracción*
- +`factus-sections.ts`: se **extraen** `fmt`/`buildCustomer`/`buildItems`/`buildPaymentDetails` (antes privadas del builder de factura) para reuso.
- `factus-request.builder.ts`: pasa a **importar** esas secciones (misma salida; menos LoC).
- +`factus-credit-note.builder.ts`, +`factus-credit-note.reader.ts`.
- `factus.types.ts`: +`FactusCreditNoteRequest`.
- `factus.provider.ts`: +`creditNotePath`, +`toCreditNoteRequest`, +`fromCreditNoteResponse`, +`resolveCreditNoteRangeId` (+ caché).
- `configuration.ts`: +`creditNoteNumberingRangeId` (env `FACTUS_CREDIT_NOTE_NUMBERING_RANGE_ID`).

**`credit-notes/` (nuevo módulo, paralelo a `invoices/`)** — *nuevo*
- DTOs, repositorio (interfaz + Prisma), mapper, service, controller, cola, processor, módulo.
- **Reúsa** `InvoiceEventsSubject` (Observer) y `CallbackService` (`@Global`).

**Persistencia** — *nuevo*
- `schema.prisma`: +modelos `CreditNote` y `CreditNoteEvent` (enums `InvoiceStatus`/`CallbackStatus` reutilizados).

**Wiring** — *aditivo*
- `injection.tokens.ts`: +`CREDIT_NOTE_REPOSITORY_TOKEN`.
- `app.module.ts`: +`CreditNoteModule`.
- `translation.keys.const.ts` + i18n `es/en`: +claves `credit_notes.*`.

## 5.2 Código «después» (piezas clave)

### `provider.operations.ts` (aditivo)
```ts
/**
 * «pure orchestration» — Nueva operación añadida SIN modificar issueInvoice ni
 * los proveedores existentes (Open/Closed en el eje de operaciones, M1).
 */
export const issueCreditNote = async (
  cap: ProviderCapabilities,
  creditNote: CreditNote,
): Promise<CreditNoteResult> => {
  const payload = await cap.toCreditNoteRequest(creditNote);
  const raw = await cap.post(cap.creditNotePath, payload);
  return cap.fromCreditNoteResponse(raw);
};
```

### `provider.interface.ts` (aditivo — `<<algebra>>`)
```ts
  /** Ruta de emisión/validación de nota crédito (p. ej. `/v2/credit-notes/validate`). */
  readonly creditNotePath: string;
  // ...
  /** Traduce la nota crédito de dominio al payload del proveedor. */
  toCreditNoteRequest(creditNote: CreditNote): Promise<unknown>;
  /** Lee la respuesta de emisión de nota crédito y produce el VO inmutable. */
  fromCreditNoteResponse(raw: unknown): CreditNoteResult;
```

### `domain/credit-note.entity.ts` (entidad OO, Criterio 1.1)
Entidad con identidad (`referenceCode`) y ciclo de vida (`setNumberingRange`).
Campos propios: `correctionConceptCode` (obligatorio), `customizationId?`,
`billNumber?`. **Reúsa** los VOs de la factura. `customer?` opcional (R2.3).
Factoría `fromDto` imperativa (recorre ítems/impuestos/pagos con bucles).

### `domain/credit-note-result.ts` (`<<ValueObject>>` `{immutable}`)
```ts
export class CreditNoteResult {
  readonly creditNoteNumber?: string;
  readonly cude?: string;            // nota crédito → CUDE, no CUFE
  readonly qrUrl?: string; readonly publicUrl?: string;
  readonly pdfUrl?: string; readonly xmlUrl?: string;
  readonly raw: unknown;
  constructor(props: CreditNoteResultProps = {}) { /* ... */ Object.freeze(this); }
}
```

### `factus/factus-sections.ts` (`<<module>>` `<<pure>>` — extracción compartida)
```ts
export const fmt = (v: number | undefined, fallback: number): string =>
  (v ?? fallback).toFixed(2);
export const buildCustomer = (customer): FactusCustomer => ({ /* ... */ });
export const buildItems = (items): FactusItem[] => items.map(/* ... */);
export const buildPaymentDetails = (details): FactusPaymentDetail[] => /* R1 */;
```

### `factus/factus-credit-note.builder.ts` (`<<pure>>`)
```ts
export const applyCreditNoteDefaults = (partial, creditNote): FactusCreditNoteRequest => ({
  ...partial,
  customization_id: creditNote.customizationId ?? '20',   // R2.2
  numbering_range_id: creditNote.numberingRangeId ?? 0,
});
export const buildFactusCreditNoteRequest = (creditNote): FactusCreditNoteRequest =>
  applyCreditNoteDefaults({
    reference_code: creditNote.referenceCode,
    correction_concept_code: creditNote.correctionConceptCode,
    bill_number: creditNote.billNumber,
    observation: creditNote.observation,
    payment_details: buildPaymentDetails(creditNote.paymentDetails),   // REUSA
    customer: creditNote.customer ? buildCustomer(creditNote.customer) : undefined, // R2.3
    items: buildItems(creditNote.items),                               // REUSA
  }, creditNote);
```

### `factus/factus-credit-note.reader.ts` (`<<pure>>`)
Lectura defensiva `data.credit_note ?? data.bill ?? data`; `cude ?? cufe`;
URLs bajo `data.links`. Produce `CreditNoteResult` inmutable.

### `factus.provider.ts` (álgebra-instancia — aditivo)
```ts
  get creditNotePath(): string { return `/${this.v}/credit-notes/validate`; }

  async toCreditNoteRequest(creditNote: CreditNote): Promise<unknown> {
    const current = creditNote.numberingRangeId;
    const numberingRangeId =
      current && current > 0 ? current : await this.resolveCreditNoteRangeId();
    creditNote.setNumberingRange(numberingRangeId);
    return buildFactusCreditNoteRequest(creditNote);
  }

  fromCreditNoteResponse(raw: unknown): CreditNoteResult {
    return readFactusCreditNoteResponse(raw as FactusBillResponse);
  }

  // resolveCreditNoteRangeId(): reúsa fetchNumberingRanges(); filtra por
  // document que incluya "nota" + "credito"/"crédito"; caché TTL propia;
  // override FACTUS_CREDIT_NOTE_NUMBERING_RANGE_ID.
```

### Pipeline `credit-notes/` (nuevo, paralelo a `invoices/`)
- **`dto/create-credit-note.dto.ts`** — reúsa `CustomerDto`/`InvoiceItemDto`/`PaymentDetailDto`; +`correctionConceptCode!` (`@IsNotEmpty`), `customizationId?`, `billNumber?`, `referenceCode!`, `observation?`, `sendEmail?`, `callbackUrl?`, `seller?`, `total?`. `customer?` opcional.
- **`credit-note.repository.interface.ts` / `.repository.ts`** — Prisma sobre `creditNote`/`creditNoteEvent` (único punto que toca Prisma).
- **`credit-note.mapper.ts` / `dto/credit-note-response.dto.ts`** — entidad → DTO público (oculta payloads crudos).
- **`credit-note.service.ts`** — `enqueue(dto, key)` idempotente + persiste `PENDING` + encola.
- **`processors/credit-note-issue.processor.ts`** — `issueCreditNote(provider, CreditNote.fromDto(dto))` → persiste `ISSUED`/`FAILED` → `InvoiceEventsSubject.notifyProcessed` (REUSA) → `CallbackService.notify` (REUSA).
- **`queue/credit-note-queue.constants.ts`** — `CREDIT_NOTE_ISSUE_QUEUE`.
- **`credit-note.controller.ts`** — `POST /credit-notes` (202), `GET /credit-notes/:id`, `GET /credit-notes`.
- **`credit-note.module.ts`** — registra cola, controller, service, repo, processor; importa `ProvidersModule` + `ObserversModule`.

### `schema.prisma` (nuevo modelo)
```prisma
model CreditNote {
  id             String        @id @default(uuid())
  tenantId       String
  provider       String
  idempotencyKey String        @unique
  referenceCode  String
  correctionConceptCode String
  customizationId       String?
  billNumber            String?
  status         InvoiceStatus @default(PENDING)
  requestPayload Json
  providerCreditNoteNumber String?
  cude                String?  @db.VarChar(255)
  qrUrl String? @db.Text
  publicUrl String? @db.Text
  pdfUrl String? @db.Text
  xmlUrl String? @db.Text
  providerRawResponse Json?
  errorCode String?
  errorMessage String? @db.Text
  attempts Int @default(0)
  callbackUrl String? @db.Text
  callbackStatus CallbackStatus @default(NONE)
  issuedAt DateTime?
  isDeleted Boolean @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  events CreditNoteEvent[]
  @@index([tenantId, status])
  @@index([provider, providerCreditNoteNumber])
  @@index([referenceCode])
  @@map("credit_notes")
}

model CreditNoteEvent {
  id String @id @default(uuid())
  creditNoteId String
  creditNote CreditNote @relation(fields: [creditNoteId], references: [id], onDelete: Cascade)
  type String
  detail Json?
  createdAt DateTime @default(now())
  @@index([creditNoteId])
  @@map("credit_note_events")
}
```
> Requiere `pnpm prisma generate` (tipos del cliente) y una migración
> (`prisma migrate dev` / `db push`). El agente **no** ejecuta la migración
> contra la BD; se deja al desarrollador.

## 5.3 Diagramas «después» (con el perfil de la técnica)

**Álgebra de proveedores** — aparece `<<algebra>>`, `<<pure>>` y la operación nueva:
![Clases — providers (después)](diagrams/providers/after-clases.svg)
Fuente: [`after-clases.mmd`](diagrams/providers/after-clases.mmd)

**Dominio** — `<<ValueObject>>` `{immutable}` y reuso de VOs:
![Clases — domain (después)](diagrams/domain/after-clases.svg)
Fuente: [`after-clases.mmd`](diagrams/domain/after-clases.mmd)

**Traducción Factus** — `factus-sections` compartido, builders/readers `<<pure>>`:
![Clases — translation (después)](diagrams/translation/after-clases.svg)
Fuente: [`after-clases.mmd`](diagrams/translation/after-clases.mmd)

**Pipeline** — módulo `credit-notes/` paralelo; reúsa Observer y Callback:
![Clases — pipeline (después)](diagrams/pipeline/after-clases.svg)
Fuente: [`after-clases.mmd`](diagrams/pipeline/after-clases.mmd)

## 5.4 Cambios anticipados absorbidos (por paso)

| Paso δ | Dónde ocurre en el nuevo diseño | Archivos tocados | LoC modificadas vs añadidas |
|---|---|---|---|
| **δ₁ — nueva operación (`issueCreditNote`)** | 1 función en `provider.operations.ts` + 3 primitivas por proveedor | `provider.operations.ts` (+), `provider.interface.ts` (+), `factus.provider.ts` (+) | ~0 modificadas / ~40 añadidas. `issueInvoice` sin tocar |
| **δ₂ — nuevo dato (`CreditNote`/`CreditNoteResult`)** | entidad + VO nuevos, reusando VOs | `domain/*` (2 nuevos) | 0 modificadas / ~210 añadidas |
| **δ₃ — nueva variante de mapeo (Factus nota crédito)** | builder/reader nuevos + secciones extraídas | `factus-*` | ~30 movidas (extracción) / ~90 añadidas |
| **Cableado (guiado)** | módulo `credit-notes/` paralelo | ~11 nuevos + 3 wiring | ~10 modificadas / ~450 añadidas |

**Auto-verificación de paridad de diagramas:** módulos intervenidos = {providers,
domain, translation, pipeline} = 4/4 con `baseline` **y** `after`. ✅
