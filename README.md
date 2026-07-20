# luriun-einvoicing

Multi-provider **electronic invoicing** microservice for the Luriun platform.
It receives a canonical invoice from `luriun-api`, normalizes it, and issues it
through a provider (Factus first) using the **Strategy pattern**. Issuance is
**asynchronous** (BullMQ), and when an invoice is processed the service notifies
**observers** (seller email) and an optional signed **callback** to `luriun-api`.

**Stack:** NestJS 11 · Node 24 · TypeScript · Prisma (MySQL 8) · BullMQ (Redis) ·
Docker · Swagger/OpenAPI + Scalar.

> Architecture & roadmap: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) ·
> Provider details: [`docs/factus-integration.md`](docs/factus-integration.md)

## Features

- **Strategy pattern** for providers: `IInvoiceProvider` + `InvoiceProviderContext`,
  with **Factus (v2)** implemented (OAuth2 with refresh + cache, canonical↔Factus
  mapper, automatic numbering-range resolution, 401 retry).
- **Asynchronous issuance**: `POST /invoices` → `202` → BullMQ queue →
  `InvoiceIssueProcessor` calls the provider, persists the result (CUFE/number),
  fires the **Observer** and the signed **callback**. Idempotency via
  `X-Idempotency-Key`, retries with backoff, event log.
- **Observer pattern** for "invoice processed": the customer email is sent by
  Factus (`send_email: true`); our observer notifies the **seller**. Easily
  extensible (webhook, metrics, Slack, …).
- **Interactive API docs** (Scalar) at `/docs` and raw OpenAPI at `/openapi.json`.
- **Health** endpoint reporting DB, providers and observers.
- Global **S2S** auth (shared JWT), Helmet, strict CORS, rate limiting,
  fail-closed env validation, structured logging (Pino).
- Unit + e2e tests.

## Running the project

Copy the environment file and fill in your Factus credentials:

```bash
cp .env.example .env   # set FACTUS_* (sandbox) values
```

> **Run every `docker compose` command from the project root**
> (`~/sites/luriun-einvoicing`). Compose derives the project name from this
> folder, so running from a renamed/copied folder starts a *separate* stack.

### Development (hot reload) — recommended

Runs in watch mode with `./src` bind-mounted, so **code changes reload
automatically** — no image rebuild for ordinary edits:

```bash
cd ~/sites/luriun-einvoicing
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

Once it's up:

| What | URL |
|---|---|
| API | http://localhost:3002 |
| **API docs (Scalar)** | **http://localhost:3002/docs** |
| OpenAPI 3 spec (JSON) | http://localhost:3002/openapi.json |
| Mailpit (emails) | http://localhost:8025 |

Two things to keep in mind:

- **Adding a dependency requires a rebuild.** `node_modules` lives inside the
  image (not bind-mounted, to avoid host↔container native-binary mismatches), so
  after a new package is added run `... up --build` again. Editing existing code
  does not need a rebuild.
- **Env vars are read once at startup.** After editing `.env`, recreate the
  container: `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d`.

### Production-like

```bash
docker compose up --build
```

### Local (without Docker for the app)

```bash
docker compose up -d mysql redis mailpit
pnpm install && pnpm prisma:generate
pnpm start:dev
```

Ports are chosen so this service can run alongside `luriun-api`:
API `3002`, MySQL `3307`, Redis `6380`, Mailpit UI `8025` / SMTP `1025`.

## API documentation

The API is documented with **OpenAPI 3** (generated from the code by
`@nestjs/swagger`) and rendered with **Scalar**, a modern interactive reference
with a built-in API client. It's always in sync with the code — no manual upkeep.

- **Interactive reference:** http://localhost:3002/docs
- **OpenAPI 3 spec (JSON):** http://localhost:3002/openapi.json — import it into
  Bruno/Postman or use it to generate clients.

Both are public (no auth). Endpoints reference:

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | public | Service status (DB, providers, observers) |
| POST | `/invoices` | S2S Bearer | Issue an invoice (202, async) |
| GET | `/invoices` | S2S Bearer | List invoices (cursor pagination) |
| GET | `/invoices/:id` | S2S Bearer | Invoice status/result |
| GET | `/factus/numbering-ranges` | S2S Bearer | List the account's Factus numbering ranges |

Protected endpoints require an S2S JWT signed with `S2S_JWT_SECRET`. For local
testing generate one with `pnpm token:dev`, or use the Bruno collection in
`bruno/luriun-einvoicing` (it mints the token automatically).

## Testing it with Bruno

A ready-to-use [Bruno](https://usebruno.com) collection lives in
`bruno/luriun-einvoicing`:

1. Open it in Bruno via **Open Collection** (not Import) → select the folder.
2. Pick the **Local** environment and make sure `s2sSecret` matches your
   `S2S_JWT_SECRET`.
3. Run **Create Invoice** → **Get Invoice**. The Bearer token is generated
   automatically in the collection pre-request script.

## Scripts

| Command | Description |
|---|---|
| `pnpm start:dev` | Watch mode |
| `pnpm build` | Compile to `dist/` |
| `pnpm test` / `pnpm test:e2e` | Unit / e2e tests |
| `pnpm lint` | ESLint (with fix) |
| `pnpm prisma:migrate` | Dev migration |
| `pnpm token:dev` | Print a valid S2S JWT for manual testing |
| `pnpm mail:smoke` | Emit a demo "invoice processed" event to Mailpit |

## Environment variables

See [`.env.example`](.env.example). Never commit the real `.env` or provider
credentials. Key groups: database (`DATABASE_URL`), Redis (`REDIS_URL`), Factus
(`FACTUS_*`), SMTP/Mailpit (`SMTP_*`), and security (`S2S_JWT_SECRET`,
`CALLBACK_SECRET`).

## Project structure

```
src/
├─ main.ts                 # bootstrap: Helmet, CORS, validation, Swagger/Scalar
├─ app.module.ts
├─ common/                 # envelope, cursor pagination, HMAC, filters, guards, validation
├─ config/                 # typed config + fail-closed env validation
├─ i18n/                   # i18n (es/en) + translation keys
├─ providers/              # Strategy pattern
│  ├─ provider.interface.ts / provider.context.ts
│  └─ factus/              # FactusProvider, auth, mapper, types, controller
├─ invoices/               # POST/GET invoices, service, repository, queue, processor
├─ observers/              # Observer pattern (subject + email observers)
├─ email/                  # MailerService (SMTP)
├─ callbacks/              # signed callback to luriun-api
└─ health/                 # /health
```
