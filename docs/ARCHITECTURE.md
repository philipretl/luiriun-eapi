# Architecture

`luriun-einvoicing` is a standalone microservice that abstracts electronic
invoicing (DIAN, Colombia) behind a provider-agnostic contract. `luriun-api`
sends a **canonical invoice**; the service handles the fiscal representation and
transport to a provider (Factus first).

## Design principles

- **Provider abstraction (Strategy).** The core never talks to a provider
  directly. It resolves an `IInvoiceProvider` by key and delegates. Adding a new
  provider (e.g. Alegra) is a new class + registration — zero changes to the core.
- **Canonical model.** `luriun-api` sends business data already priced; the
  microservice does not recalculate amounts. The canonical model carries the
  standard DIAN codes, and each provider maps them to its own format.
- **Asynchronous issuance.** `POST /invoices` returns `202` immediately and the
  actual provider call happens in a background worker, so a slow/unavailable
  provider never blocks the sale. Retries, idempotency and an event log make it
  resilient.
- **Extensibility via Observer.** When an invoice is processed, a subject
  notifies independent observers (seller email today; webhook/metrics/Slack
  tomorrow) without the emitter knowing them.

## Component view

```mermaid
flowchart LR
  api["luriun-api"] -->|POST /invoices (S2S JWT)| ctrl["InvoiceController"]
  ctrl --> svc["InvoiceService"]
  svc -->|persist PENDING + enqueue| db[("MySQL")]
  svc --> q(["BullMQ queue (Redis)"])
  q --> proc["InvoiceIssueProcessor"]
  proc --> ctx["InvoiceProviderContext (Strategy)"]
  ctx --> factus["FactusProvider"]
  factus -->|"POST /v2/bills/validate"| ext["Factus API"]
  proc --> subj["InvoiceEventsSubject (Observer)"]
  subj --> seller["SellerInvoiceEmailObserver → SMTP/Mailpit"]
  proc -->|signed HMAC callback| api
  proc --> db
```

## Issuance flow (happy path)

```mermaid
sequenceDiagram
  participant API as luriun-api
  participant C as InvoiceController
  participant S as InvoiceService
  participant Q as BullMQ
  participant P as InvoiceIssueProcessor
  participant F as FactusProvider
  participant DIAN as Factus/DIAN
  participant O as Observers

  API->>C: POST /invoices (canonical + callbackUrl)
  C->>S: enqueue(dto, idempotencyKey)
  S->>S: idempotency check
  S-->>API: 202 { id, status: PENDING }
  S->>Q: add job(invoiceId)
  Q->>P: process(invoiceId)
  P->>F: issueInvoice(canonical)
  F->>DIAN: POST /v2/bills/validate
  DIAN-->>F: { number, CUFE, ... }
  F-->>P: CanonicalIssueResult
  P->>P: persist ISSUED (CUFE)
  P->>O: notifyProcessed(event)
  P->>API: signed callback (result)
```

## Failure handling

- **Retries with backoff** in the processor (5 attempts). Business `4xx` from the
  provider → `FAILED` immediately; `5xx`/timeout/network → retry. The last error
  is persisted on every attempt (visible via `GET /invoices/:id`), and the final
  attempt marks `FAILED` and notifies observers/callback.
- **Expired token (401):** the provider invalidates the token, re-authenticates
  and retries once within the same call.
- **Idempotency:** a unique `idempotencyKey`/`referenceCode` prevents double
  issuance across `luriun-api` retries.
- **Isolated observers:** one failing observer (e.g. SMTP down) does not block
  the others (`Promise.allSettled`).

## Layers (conventions inherited from luriun-api)

`Controller → Service → Repository → Prisma`. The controller only routes and
returns the `{ statusCode, data }` envelope. The repository is the only layer
that touches Prisma. Services depend on interfaces via injection tokens (Dependency
Inversion), never on concrete classes. Mappers convert entities ↔ DTOs. All
`throw`s use i18n messages.

## Patterns in this codebase

### Strategy — providers

`src/providers/provider.context.ts` receives a `Record<string, IInvoiceProvider>`
by token and resolves by key, throwing an i18n error if unknown. `providers.module.ts`
registers the record. See [`docs/factus-integration.md`](factus-integration.md).

### Observer — invoice processed

`src/observers/invoice-events.subject.ts` holds the observers (injected by token)
and calls `notifyProcessed(event)`. Observers implement `IInvoiceObserver`.
Currently registered: `SellerInvoiceEmailObserver` (the customer email is sent by
Factus). To add a reaction, implement `IInvoiceObserver` and add it to the array
in `observers.module.ts`.

## Key decisions

| Decision | Choice | Rationale |
|---|---|---|
| Topology | Standalone service | Deploy/scale independently of luriun-api |
| Persistence | Own MySQL + Prisma | Traceability, idempotency, retries, audit |
| Issuance | Async (queue + callback) | Resilience to provider slowness/outage |
| Provider credentials | Single account (env) | Simplicity; `tenantId` column kept for future per-tenant |
| Customer email | Sent by Factus (`send_email`) | Official DIAN email with PDF/XML |
| Seller email | Our Observer | Factus does not notify the internal seller |
| DB schema sync | `prisma db push` | No migration files yet; switch to migrations when the model stabilizes |

## Roadmap

Done: provider Strategy + Factus v2, async issuance, Observer + Mailpit, callback,
API docs. Next: catalog sync (Fase 4), luriun-api integration (Fase 5), second
provider — Alegra (Fase 7).
