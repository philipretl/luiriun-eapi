# Factus integration (API v2)

The current sandbox credentials are **V2**. Source of truth: the official
downloadable collection at
`https://developers.factus.com.co/collections/api-factus-v2.json` (do not rely on
third-party repos).

## Base URL & versioning

- Base: `https://api-sandbox.factus.com.co`
- Auth: `POST /oauth/token` (password grant, **no** version prefix).
- Functional endpoints use the **`/v2/`** prefix, configurable via the
  `FACTUS_API_VERSION` env var (default `v2`, exposed as `factus.apiVersion` and
  used by `FactusProvider`).

## Authentication

`FactusAuthService` obtains the OAuth2 token (`password` grant), caches it in
memory until shortly before expiry, refreshes it with the refresh token
(single-flight to avoid concurrent auth storms), and invalidates + re-authenticates
on a `401`.

## Endpoints used

| Purpose | Method + path |
|---|---|
| Issue & validate invoice | `POST /v2/bills/validate` |
| View invoice | `GET /v2/bills/show/{number}` |
| Download PDF | `GET /v2/bills/download-pdf/{number}` |
| Numbering ranges | `GET /v2/numbering-ranges` (proxied as `GET /factus/numbering-ranges`) |

## Automatic numbering range

The `numbering_range_id` is account-specific. The client does **not** send it: the
provider resolves it automatically by listing the account's ranges and picking the
**active "Factura de Venta" (sales invoice)** one, caching it for 10 minutes. It can
be overridden by env `FACTUS_NUMBERING_RANGE_ID` or by sending `numberingRangeId`
in the request body.

## v2 request body

v2 uses **codes** (strings), not ids. `payment_details` and `items[].taxes` are
arrays.

```json
{
  "reference_code": "SALE-...",
  "document": "01",
  "numbering_range_id": 389,
  "operation_type": "10",
  "send_email": true,
  "observation": "...",
  "payment_details": [
    { "payment_form": 1, "payment_method_code": "10", "amount": "59500" }
  ],
  "customer": {
    "identification_document_code": "31",
    "identification": "123456789",
    "company": "...",
    "trade_name": "...",
    "address": "...",
    "email": "...",
    "phone": "...",
    "legal_organization_code": "1",
    "tribute_code": "ZZ",
    "country_code": "CO",
    "municipality_code": "68679"
  },
  "items": [
    {
      "code_reference": "P-001",
      "name": "Product",
      "quantity": "1.00",
      "discount_rate": "0.00",
      "price": "50000.00",
      "unit_measure_code": "94",
      "standard_code": "999",
      "taxes": [{ "code": "01", "rate": "19.00" }]
    }
  ]
}
```

### Common DIAN codes (verify against your account)

| Field | Example | Meaning |
|---|---|---|
| `document` | `01` | Sales invoice |
| `operation_type` | `10` | Standard |
| `payment_form` | `1` / `2` | Cash / credit |
| `payment_method_code` | `10` | Cash |
| `identification_document_code` | `13` / `31` | National ID / NIT |
| `legal_organization_code` | `1` / `2` | Legal entity / natural person |
| `tribute_code` | `01` / `ZZ` | VAT / not applicable |
| `unit_measure_code` | `94` | Unit |
| `standard_code` | `999` | Generic |
| `taxes[].code` | `01` | VAT |

Quantities and prices are sent as strings with two decimals (the mapper applies
`toFixed(2)`).

## Mapping

- Canonical → Factus: `FactusMapper.toFactusRequest` (see the canonical model in
  `src/providers/provider.interface.ts`).
- Factus → canonical result: `FactusMapper.toCanonicalResult`, read defensively
  (`data.bill.*` with fallbacks). The full raw response is stored in
  `Invoice.providerRawResponse`.

## Error handling

Factus is **synchronous**: `POST /v2/bills/validate` returns the validated invoice
(number + CUFE) in the same HTTP response — there are no Factus webhooks. On a
non-401 error, the provider surfaces the provider's HTTP status and body as the
`errorMessage`, so validation problems (e.g. an invalid catalog code) are
diagnosable from `GET /invoices/:id`.
