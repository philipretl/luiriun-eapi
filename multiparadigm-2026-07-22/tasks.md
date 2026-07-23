# Propuestas y estado

Auditoría universal (`agent.md` §4): ninguna tarea se aplica sin aprobación humana explícita.
Estado actual: **todas ⏳ pendientes**. Con `--dry-run` no se editaría el código; en corrida normal se
aplican **solo** las aprobadas y se corre `jest` para verificar preservación de comportamiento.

| # | Propuesta | Módulo · archivo | Modo | Criterio (Tabla 4.1) | Estado |
|---|---|---|---|---|---|
| P1 | `FactusRequestBuilder` → módulo funcional (pipeline puro) | `providers/factus/factus-request.builder.ts` | autónoma | 1.2 · 2.2 (M4) | 🚀 aplicada |
| P2 | `IssueResult` → objeto de valor inmutable `«ValueObject» {immutable}` | `providers/domain/issue-result.ts` | autónoma | 1.1 (M4) | 🚀 aplicada |
| P3 | `FactusResponseReader` → función pura `readFactusResponse` | `providers/factus/factus-response.reader.ts` | autónoma | 1.2 (M4) | 🚀 aplicada |
| P4 | Defaults DIAN (R1) → `applyDianDefaults` puro | `providers/factus/factus-request.builder.ts` | autónoma | 3.1 · 1.2 (M4) | 🚀 aplicada |
| P5 | `IInvoiceObserver` → HOF `NamedReaction` (conserva `name`) | `observers/invoice-observer.interface.ts` + subject + módulo + email | guiada | 2.1 (M4) | 🚀 aplicada |
| P6 | `IInvoiceProvider` → `«algebra»` de capacidades + operaciones como funciones (tagless final) | `providers/provider.interface.ts` + `provider.operations.ts` + contexto + módulo + service + processor + Factus | guiada | 2.2 híbrido / Expression Problem (M1) | 🚀 aplicada |

## Checklist

- [x] **P1** — pipeline puro `Invoice → FactusBillRequest`; `FactusProvider.toRequest` usa
  `buildFactusRequest`. Verificado con `factus-request.builder.spec.ts` (✅).
- [x] **P2** — `IssueResult` inmutable; consumidores leen por propiedad de solo lectura (transparente).
- [x] **P3** — `readFactusResponse(response)`; verificado con `factus-response.reader.spec.ts` (✅).
- [x] **P4** — defaults DIAN extraídos a `applyDianDefaults` puro invocado por P1.
- [x] **P5** — `NamedReaction` (conserva `name`); email observers → fábricas de reacción. Verificado
  con `invoice-events.subject.spec.ts` y `invoice-email.observers.spec.ts` (✅).
- [x] **P6** — `ProviderCapabilities` (álgebra) + `provider.operations.ts`; `FactusProvider`
  implementa el álgebra; contexto/service/processor usan las funciones-operación. Verificado con
  `provider.context.spec.ts` e `invoice.service.spec.ts` (✅).

## Preguntas abiertas — RESUELTAS (2026-07-23)

1. **P5** — ¿conservar el `name` de los observers? → **Sí.** Se adopta `NamedReaction`.
2. **P6** — ¿proliferarán las **operaciones** de `IInvoiceProvider`? → **Sí.** Se abre el eje de
   operaciones del Expression Problem; se adopta la reformulación M1 (ver Fase 5 §P6, Fase 6 §6.4).

## Aplicación — COMPLETADA (2026-07-23)

El desarrollador aprobó **aplicar todos los cambios**. Las seis propuestas (P1–P6) se aplicaron al
working tree. Verificación de preservación de comportamiento:

- **`npx tsc --noEmit`** → sin errores.
- **`npx jest`** → **7 suites, 21 tests, todos en verde** (specs actualizados al nuevo API, mismas
  aserciones de comportamiento).
- **`npx nest build`** → exit 0.

Sin commit ni push (regla dura #11): el trabajo queda como diff revisable en la rama actual
`refactor/oo-baseline-pre-multiparadigma`.

### Archivos tocados
- **Dominio:** `providers/domain/issue-result.ts` (inmutable).
- **Traducción:** `providers/factus/factus-request.builder.ts` (pipeline puro + `applyDianDefaults`),
  `providers/factus/factus-response.reader.ts` (`readFactusResponse`).
- **Proveedores (M1):** `providers/provider.interface.ts` (`ProviderCapabilities`),
  `providers/provider.operations.ts` (nuevo), `providers/factus/factus.provider.ts`,
  `providers/provider.context.ts`, `providers/providers.module.ts`,
  `invoices/invoice.service.ts`, `invoices/processors/invoice-issue.processor.ts`.
- **Observers (M4):** `observers/invoice-observer.interface.ts`, `observers/invoice-events.subject.ts`,
  `observers/email/{customer,seller}-invoice-email.observer.ts`, `observers/observers.module.ts`.
- **Specs actualizados:** request/response readers, subject, email reactions, provider context,
  invoice service.
- **Tokens:** `types/tokens/injection.tokens.ts` (comentarios).
