# Propuestas y estado

> Implementar la operación **nota crédito** para Factus con la técnica FP/OO.
> **Aprobadas y aplicadas** al working tree el 2026-07-23 (sin commit).
> Verificación: `prisma generate` ✅ · `pnpm build` ✅ · `pnpm lint:check` ✅ ·
> `pnpm test` **21/21** ✅ (comportamiento de la factura preservado).

| # | Propuesta | Módulo · archivo | Modo | Criterio (Tabla 4.1) | Estado |
|---|---|---|---|---|---|
| P1 | Operación `issueCreditNote` + 3 primitivas en el álgebra | `provider.operations.ts`, `provider.interface.ts` | autónoma | 2.2 (Expression Problem, M1) | 🚀 aplicada |
| P2 | Entidad `CreditNote` (reúsa VOs) + VO `CreditNoteResult` `{immutable}` | `providers/domain/*` | autónoma | 1.1 · 3.1 | 🚀 aplicada |
| P3 | Builder/reader puros de nota crédito + extracción `factus-sections` | `providers/factus/*` | autónoma | 1.2 · 3.1 (M4) | 🚀 aplicada |
| P4 | `FactusProvider`: ruta + traducciones + `resolveCreditNoteRangeId` + config | `factus.provider.ts`, `configuration.ts` | autónoma | 2.1 (M6) | 🚀 aplicada |
| P5 | Extensión del **contrato** del álgebra (3 primitivas) | `provider.interface.ts` | **guiada (G1 ✅)** | 3.1 | 🚀 aplicada |
| P6 | Pipeline asíncrono `credit-notes/` (DTO·repo·mapper·service·controller·cola·processor·módulo) | `src/credit-notes/*` | **guiada (G2 ✅)** | 3.1 (M6) | 🚀 aplicada |
| P7 | Persistencia: modelos Prisma `CreditNote`/`CreditNoteEvent` + tokens + wiring + i18n | `schema.prisma`, `app.module.ts`, … | autónoma | 3.1 | 🚀 aplicada |

- [ ] **P1** — añade la operación y su vocabulario primitivo, sin tocar `issueInvoice`.
- [ ] **P2** — entidad OO + VO inmutable, reusando `Customer`/`InvoiceItem`/`PaymentDetail`/`Tax`.
- [ ] **P3** — pipelines puros; extrae secciones compartidas por factura y nota crédito.
- [ ] **P4** — Factus como álgebra-instancia: rango de numeración propio de notas crédito.
- [ ] **P5** — contrato del álgebra (decisión guiada G1, ya resuelta).
- [ ] **P6** — cableado asíncrono completo (decisión guiada G2, ya resuelta).
- [ ] **P7** — persistencia + registro de módulo + claves i18n.

## Post-aplicación (tras aprobar)

1. `pnpm prisma generate` (tipos del cliente Prisma).
2. `pnpm build && pnpm lint:check && pnpm test` (verificar preservación de comportamiento).
3. Migración de BD por el desarrollador: `pnpm prisma migrate dev` / `db push`.
4. Variables de entorno nuevas: `FACTUS_CREDIT_NOTE_NUMBERING_RANGE_ID` (opcional).
