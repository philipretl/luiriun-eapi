## 5. Propuesta de refactorización

> **Ninguna** de estas propuestas se ha aplicado al working tree. Se entregan como propuestas
> revisables (estilo *pull request*). Se aplican **solo** las aprobadas (auditoría universal).
> El comportamiento observable se preserva; se verifica con la suite `jest` existente.

### 5.1 Diff conceptual (módulo por módulo)

- **P1 · `factus/factus-request.builder.ts` → `factus/factus-request.ts` (módulo funcional).**
  - Antes: clase `FactusRequestBuilder` instanciada por petición; `this.invoice`; métodos privados
    `buildCustomer/buildItems/buildPaymentDetails` con bucles `for` acumuladores.
  - Después: funciones puras exportadas; `buildItems` con `map`; sin estado por-instancia. La firma
    de entrada es el dato (`Invoice`), no un campo del objeto.
- **P2 · `domain/issue-result.ts` → objeto de valor inmutable.**
  - Antes: 7 setters + 7 getters mutando campos privados.
  - Después: campos `readonly` fijados una vez en el constructor (o `type` + `Object.freeze`), sin
    setters. `«ValueObject» {immutable}`.
- **P3 · `factus/factus-response.reader.ts` → `readFactusResponse(response)` (función pura).**
  - Antes: clase por-respuesta con `this.response`; arma `IssueResult` por setters.
  - Después: función pura que construye el `IssueResult` inmutable de P2 de una sola vez.
- **P4 · defaults DIAN (R1) → `applyDianDefaults` puro.** Extrae la política de datos por defecto a
  una tabla/función pura, invocada desde el pipeline de P1.
- **P5 · (guiada, ✅ resuelta) `IInvoiceObserver` → HOF.** Reemplazar la interfaz de un método por
  `NamedReaction = { name, react: (event) => Promise<void> }`. Decisión del desarrollador: **se
  conserva `name`** (para `/health` y diagnóstico).
- **P6 · (guiada, ✅ resuelta) `IInvoiceProvider` → álgebra de capacidades (tagless final, M1).**
  Decisión del desarrollador: las **operaciones** del contrato **sí** proliferarán, luego se abren
  **ambos** ejes del Expression Problem. Se reformula el contrato: un proveedor pasa a ser un
  **`«algebra»` de capacidades primitivas** (`authedPost/Get/Delete`, `toRequest`, `fromResponse`) y
  las **operaciones** (`issueInvoice`, `issueCreditNote`…) se vuelven **funciones que interpretan** ese
  álgebra. Añadir una operación = una función nueva, **sin tocar los proveedores existentes**.

### 5.2 Código «después» (puntos clave, lenguaje original TypeScript)

#### P1 — `factus-request.ts` (módulo funcional, pipeline puro)
```ts
// «module» «pure» — traducción Invoice → FactusBillRequest por composición de
// funciones puras (M4). Sin estado por-instancia; la entrada es el dato.
import { Invoice } from '../domain/invoice.entity';
import { FactusBillRequest, FactusCustomer, FactusItem, FactusPaymentDetail } from './factus.types';

const fmt = (value: number | undefined, fallback: number): string => // «pure»
  (value ?? fallback).toFixed(2);

const buildCustomer = (c: Invoice['customer']): FactusCustomer => ({ // «pure»
  identification_document_code: c.identificationDocumentCode,
  identification: c.identification, dv: c.dv, names: c.names, company: c.company,
  trade_name: c.tradeName, address: c.address, email: c.email, phone: c.phone,
  legal_organization_code: c.legalOrganizationCode, tribute_code: c.tributeCode,
  country_code: c.countryCode ?? 'CO', municipality_code: c.municipalityCode,
});

const buildItems = (items: Invoice['items']): FactusItem[] => // «pure»
  items.map((item) => ({
    code_reference: item.codeReference, name: item.name,
    quantity: fmt(item.quantity, 1), discount_rate: fmt(item.discountRate, 0),
    price: fmt(item.price, 0), unit_measure_code: item.unitMeasureCode ?? '94',
    standard_code: item.standardCode ?? '999',
    taxes: item.taxes.map((t) => ({ code: t.code, rate: t.rate })),
  }));

const buildPaymentDetails = (details: Invoice['paymentDetails']): FactusPaymentDetail[] => // «pure»
  details.length === 0
    ? [{ payment_form: 1, payment_method_code: '10' }] // R1: contado por defecto
    : details.map((p) => ({
        payment_form: p.paymentForm ?? 1, payment_method_code: p.paymentMethodCode ?? '10',
        reference_code: p.referenceCode, amount: p.amount, due_date: p.dueDate,
      }));

export const buildFactusRequest = (invoice: Invoice): FactusBillRequest => // «pure»
  applyDianDefaults({
    reference_code: invoice.referenceCode,
    observation: invoice.observation,
    payment_details: buildPaymentDetails(invoice.paymentDetails),
    customer: buildCustomer(invoice.customer),
    items: buildItems(invoice.items),
  }, invoice);
```

#### P4 — `applyDianDefaults` (regla R1 como política pura)
```ts
// «pure» — política de valores por defecto DIAN/Factus, aislada del armado.
export const applyDianDefaults = (
  partial: Omit<FactusBillRequest, 'document' | 'numbering_range_id' | 'operation_type' | 'send_email'>,
  invoice: Invoice,
): FactusBillRequest => ({
  ...partial,
  document: invoice.document ?? '01',
  numbering_range_id: invoice.numberingRangeId ?? 0,
  operation_type: invoice.operationType ?? '10',
  send_email: invoice.sendEmail ?? true, // correo oficial al CLIENTE lo envía Factus
});
```

#### P2 — `IssueResult` como objeto de valor inmutable
```ts
// «ValueObject» {immutable} — construido una sola vez; igualdad por valor.
export interface IssueResult {
  readonly providerBillNumber?: string;
  readonly cufe?: string;
  readonly qrUrl?: string;
  readonly publicUrl?: string;
  readonly pdfUrl?: string;
  readonly xmlUrl?: string;
  readonly raw: unknown;
}
export const IssueResult = (props: IssueResult): IssueResult => Object.freeze({ ...props });
```
> Nota de compatibilidad: los consumidores (`processor`, `mapper`) ya leen por **getter/propiedad de
> solo lectura** (`result.providerBillNumber`), por lo que el cambio de getters a propiedades
> `readonly` es transparente para ellos. La construcción migra de setters a un único literal.

#### P3 — `readFactusResponse` (función pura)
```ts
// «module» «pure» — Response → IssueResult inmutable (sin clase por-respuesta).
export const readFactusResponse = (response: FactusBillResponse): IssueResult => { // «pure»
  const data = response.data ?? {};
  const bill = (data.bill ?? data) as Record<string, unknown>;
  const links = (bill.links ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (v == null ? undefined : String(v));
  return IssueResult({
    providerBillNumber: str(bill.number) ?? str(bill.name),
    cufe: str(bill.cufe) ?? str(bill.cude),
    qrUrl: str(links.qr) ?? str(bill.qr) ?? str(bill.qr_image),
    publicUrl: str(links.public_url) ?? str(bill.public_url) ?? str(bill.validation_url),
    pdfUrl: str(links.pdf_url) ?? str(bill.pdf_url),
    xmlUrl: str(links.xml_url) ?? str(bill.xml_url),
    raw: response,
  });
};
```
> `FactusProvider.issueInvoice` cambia dos líneas: `new FactusRequestBuilder(input).build()` →
> `buildFactusRequest(input)` y `new FactusResponseReader(response).toResult()` →
> `readFactusResponse(response)`.

#### P5 — (guiada) observer como HOF
```ts
// «lambda» — reacción a factura procesada como función; el registro asocia nombre → reacción.
export type InvoiceReaction = (event: InvoiceProcessedEvent) => Promise<void>;
export interface NamedReaction { readonly name: string; readonly react: InvoiceReaction; }
// El subject itera NamedReaction[] con la misma notificación aislada (try/catch por reacción).
```
> **Decisión (✅):** el desarrollador confirma **conservar `name`** → se adopta `NamedReaction`. El
> subject itera `NamedReaction[]` con la misma notificación aislada (try/catch por reacción) y
> `registered()` mapea `r => r.name`. `observers.module.ts` registra objetos `{ name, react }` en vez
> de clases `@Injectable`; se elimina el andamiaje de clase por observer. `MailerService` se inyecta a
> las fábricas de reacción.

#### P6 — `IInvoiceProvider` como `«algebra»` de capacidades + operaciones como funciones (M1)
```ts
// «algebra» (M1) — vocabulario primitivo que CADA proveedor provee una sola vez.
export interface ProviderCapabilities {
  readonly key: string;
  authedPost<T>(path: string, body: unknown): Promise<T>;
  authedGet<T>(path: string): Promise<T>;
  authedDelete<T>(path: string): Promise<T>;
  toRequest(invoice: Invoice): unknown;              // provider-specific (Factus, Alegra…)
  fromResponse(raw: unknown): IssueResult;           // provider-specific
}

// «module» — OPERACIONES como funciones que interpretan el algebra. Añadir una
// operación nueva = añadir una función AQUÍ; los proveedores existentes NO se tocan.
export const issueInvoice = (cap: ProviderCapabilities, invoice: Invoice) => // «pure orchestration»
  cap.authedPost('/bills/validate', cap.toRequest(invoice)).then(cap.fromResponse);

export const deleteInvoice = (cap: ProviderCapabilities, referenceCode: string) =>
  cap.authedDelete(`/bills/destroy/reference/${encodeURIComponent(referenceCode)}`);

// δ₂: nueva operación — SIN editar FactusCapabilities/AlegraCapabilities:
export const issueCreditNote = (cap: ProviderCapabilities, note: CreditNote) =>
  cap.authedPost('/credit-notes/validate', cap.toRequest(note as unknown as Invoice)).then(cap.fromResponse);
```
> **Compatibilidad y riesgo.** P6 toca un **contrato público** (`IInvoiceProvider`) consumido por
> `InvoiceProviderContext`, `InvoiceService` y `InvoiceIssueProcessor`. Es la propuesta de **mayor
> alcance**; se recomienda aplicarla **en fase aparte** de las P1–P4 (bajo riesgo). Migración
> sugerida: (1) introducir `ProviderCapabilities` y las funciones-operación conviviendo con la
> interfaz actual; (2) reescribir `FactusProvider` como `FactusCapabilities`; (3) el contexto resuelve
> capacidades; (4) retirar la interfaz vieja. Verificar en cada paso con `provider.context.spec.ts` y
> los specs de Factus.

### 5.3 Diagrama(s) «después» (con perfil de la técnica)

Traducción como pipeline puro + `IssueResult` inmutable:
![Clases — translation (después)](diagrams/translation/after-clases.svg)
Fuente: [`after-clases.mmd`](diagrams/translation/after-clases.mmd)

Dominio con objetos de valor `«ValueObject» {immutable}` y entidad `«Entity»`:
![Clases — domain (después)](diagrams/domain/after-clases.svg)
Fuente: [`after-clases.mmd`](diagrams/domain/after-clases.mmd)

Proveedores reformulados como `«algebra»` de capacidades + operaciones como funciones (P6, M1):
![Clases — providers (después)](diagrams/providers/after-clases.svg)
Fuente: [`after-clases.mmd`](diagrams/providers/after-clases.mmd)

Observers reformulados a HOF: `NamedReaction` (`«lambda»`, M4) + fábricas puras; el renderizado de
correo (Template Method) permanece en OO (P5):
![Clases — observers (después)](diagrams/observers/after-clases.svg)
Fuente: [`after-clases.mmd`](diagrams/observers/after-clases.mmd)

### 5.4 Cambios anticipados absorbidos

Ver Fase 6 para el cálculo. Resumen por paso de evolución declarado:

| Paso | Dónde ocurre (después) | Archivos tocados | LoC mod vs añadidas |
|---|---|---|---|
| δ₁ nuevo proveedor (Alegra) | nueva carpeta `providers/alegra/` (provider + `alegra-request.ts` puro + `alegra-response.ts` puro) + registro en módulo | 3 nuevos + 1 mod | añade ~+120 · mod ~+3 |
| δ₂ nueva operación `issueCreditNote` | con P6: **1 función nueva** en el módulo de operaciones; proveedores existentes **sin tocar** (salvo mapeo de payload realmente nuevo, aditivo) | 1 nuevo · 0 mod de existentes | añade ~+3 · mod **0** |
| δ₃ nueva reacción (webhook) | con P5: nueva `NamedReaction` (función) + registro | 1 nuevo + 1 mod | añade ~+15 · mod ~+2 |
| δ₃′ criterio puntual (formato/impuesto) | con P1/P4: nueva función pura inyectada en el pipeline | 1 mod | mod ~+5 |
