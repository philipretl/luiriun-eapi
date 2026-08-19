## 5. Propuesta de refactorización (aplicada tras aprobación)

### 5.1 Diff conceptual (antes vs. después)

**Núcleo `providers/` (mínimo, aditivo):**
- `providers.module.ts`: el factory del registro pasa de `[factus]` a `[factus, matias]` (+ inyección de `MatiasProvider`). **Ningún** cambio en `provider.interface.ts`, `provider.operations.ts`, `provider.context.ts`, ni en los processors/servicios.
- `domain/credit-note.entity.ts` + `credit-notes/dto/create-credit-note.dto.ts`: **+2 campos opcionales** (`referencedInvoiceUuid`, `referencedInvoiceDate`) que Matias exige en `billing_reference` y Factus ignora. Extensión no-rompedora (punto de variación controlado).

**Nuevo módulo `providers/matias/` (todo aditivo, 1 nueva *álgebra-instancia*):**

```
matias/
├── matias.provider.ts            «algebra» instancia (implements ProviderCapabilities)
├── matias-auth.service.ts        «service» PAT (Bearer estático)
├── matias-consecutive.service.ts «service»/«entity» consecutivo atómico (Prisma)
├── matias.defaults.ts            «ValueObject» {immutable} defaults de passthrough + mapa tax_id
├── matias-totals.ts              «pure» cálculo de montos (R-02)
├── matias-sections.ts            «pure» cliente/líneas/pagos (reúso factura↔NC)
├── matias-request.builder.ts     «pure» Invoice → payload Matias
├── matias-credit-note.builder.ts «pure» CreditNote → payload Matias (billing_reference)
├── matias-response.reader.ts     «pure» respuesta → IssueResult (VO inmutable)
├── matias-credit-note.reader.ts  «pure» respuesta → CreditNoteResult (VO inmutable)
└── matias.types.ts               tipos UBL 2.1
```

**Config / persistencia:**
- `config/configuration.ts`: nueva interfaz `MatiasConfig` + bloque `matias` (PAT, resolución/prefijo, defaults).
- `config/env.validation.ts`: `MATIAS_*` opcionales al bootstrap (igual que Factus).
- `.env` / `.env.example`: bloque Matias. `DEFAULT_INVOICE_PROVIDER=matias` (o `provider:"matias"` por request) selecciona el proveedor; **Factus sigue** por defecto.
- `prisma/schema.prisma`: modelo `MatiasConsecutive` (`matias_consecutives`).

### 5.2 Código «después» (puntos clave)

**Registro — único punto tocado del núcleo (`providers.module.ts`):**
```ts
const providers: ProviderCapabilities[] = [factus, matias]; // antes: [factus]
// inject: [FactusProvider, MatiasProvider]
```

**Operación reutilizada sin cambios (`provider.operations.ts`) — la misma `issueInvoice`/`issueCreditNote` sirve a Matias:**
```ts
export const issueInvoice = async (cap, invoice) => {
  const payload = await cap.toRequest(invoice);      // Matias: numera + calcula montos
  const raw = await cap.post(cap.issuePath, payload); // Matias: POST /invoice
  return cap.fromResponse(raw);                        // Matias: lee XmlDocumentKey (CUFE)
};
```

**Cálculo de montos «pure» (`matias-totals.ts`, R-02):**
```ts
export const lineExtension = (item) => round2(item.quantity * item.price * (1 - (item.discountRate ?? 0)/100));
export const legalMonetaryTotals = (lines) => { /* Σ líneas + Σ impuestos → totales legales */ };
```

**Numeración atómica «service» (`matias-consecutive.service.ts`, R-01):**
```ts
await tx.matiasConsecutive.upsert({ where, create: { current: startAt-1 }, update: {} });
const updated = await tx.matiasConsecutive.update({ where, data: { current: { increment: 1 } } });
return updated.current; // SET current = current + 1 bajo bloqueo de fila
```

### 5.3 Diagrama «después» (con perfil de la técnica)

![Clases — providers (después)](diagrams/providers/after-clases.svg)

Fuente: [`after-clases.mmd`](diagrams/providers/after-clases.mmd)

El «después» muestra la **segunda álgebra-instancia** (`MatiasProvider «algebra»`) colgando de la misma `ProviderCapabilities`, con su constelación de funciones `«pure»` (totales, secciones, builders, readers) y sus servicios `«service»` (auth PAT, consecutivo). El núcleo (`«module» operations`, `context`, `IssueResult «ValueObject»`) es **idéntico** al baseline: el delta visible es puramente aditivo.

### 5.4 Cambios anticipados absorbidos

| Paso de evolución | Dónde ocurre en el nuevo diseño | Costo (archivos · LoC) |
|---|---|---|
| **δ1 — nueva operación** (p. ej. `getDocumentStatus` unificada) | +1 función en `provider.operations.ts`; cada álgebra ya expone `get`/`toStatus`/`statusPath` | 1 archivo · ~6 LoC añadidas · 0 modificadas en proveedores |
| **δ2 — nuevo proveedor** (Matias, este cambio) | +1 carpeta `matias/*`; 2 LoC en el factory del registro | 11 archivos nuevos · 2 LoC modificadas en el núcleo |
| **δ3 — nueva variante** (campo de referencia en NC) | +2 campos opcionales en entidad+DTO; consumidos solo por el builder que los necesita | 2 archivos · ~10 LoC añadidas · 0 rupturas |

### 5.5 Auto-verificación de paridad de diagramas

Módulos intervenidos: **{providers}**. Diagramas requeridos por módulo: `baseline-clases.{mmd,svg}` + `after-clases.{mmd,svg}`.
Chequeo: `.mmd` baseline ✅ · `.mmd` after ✅ · `.svg` baseline ✅ · `.svg` after ✅ (renderizados con mermaid-cli). Resultado: **1/1 módulos con «después»**, ambos SVG existen.
