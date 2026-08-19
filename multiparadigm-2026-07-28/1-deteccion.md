## 1. Detección

- **Lenguaje y versión:** TypeScript 5.9 · **Framework / runtime:** NestJS 11, Node ≥24, axios, Prisma (MySQL), BullMQ.
- **Señales OO:** clases con estado encapsulado y getters (`Invoice`, `CreditNote`, `Customer`, `InvoiceItem`), inyección de dependencias, adaptadores de proveedor con ciclo de vida (`FactusProvider`), repositorios.
- **Señales FP:** funciones puras de traducción (`buildFactusRequest`, `readFactusResponse`, secciones compartidas), operaciones como funciones que interpretan un álgebra (`provider.operations.ts`), objetos de valor inmutables (`IssueResult`, `CreditNoteResult` con `Object.freeze`).
- **Balance de paradigma:** ~0.55 (híbrido equilibrado con leve predominio OO en la capa de entidades/servicios y FP en la capa de traducción y operaciones).
- **Subdominio(s) y paradigma que gobierna (M6):**
  - *Selección/composición de proveedores* → **FP** (álgebra tagless-final: operaciones = funciones que interpretan capacidades).
  - *Entidades fiscales con identidad y ciclo de vida* (factura, nota crédito) → **OO**.
  - *Traducción dominio↔proveedor y cálculo de montos* → **FP puro** (referencialmente transparente).
  - *Numeración persistida (consecutivo Matias)* → **OO con estado** (identidad = (tenant, tipo, prefijo), efecto persistente atómico).

El objetivo de la corrida es **absorber un nuevo proveedor (Matias API, UBL 2.1)** con un modelo de datos distinto al de Factus, midiendo si el álgebra existente lo integra sin tocar el núcleo.

### 1.1 Diagrama de línea base — estado «antes» (obligatorio)

UML estándar neutro (sin el perfil de la técnica): el álgebra de proveedores con **un solo** proveedor concreto (Factus), tal como se encontró antes de la intervención.

![Clases — providers (antes)](diagrams/providers/baseline-clases.svg)

Fuente: [`baseline-clases.mmd`](diagrams/providers/baseline-clases.mmd)
Observación de la foto neutra: `ProviderCapabilities` es la interfaz que todos los proveedores implementan; las operaciones (`issueInvoice`, `issueCreditNote`, …) son funciones externas que reciben la interfaz. El registro `INVOICE_PROVIDERS_TOKEN` mapea clave→proveedor. Añadir un proveedor no exige, a priori, tocar operaciones ni contexto.
