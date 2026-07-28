# 1. Detección

> Modo de la técnica (guía §5): **componentes nuevos**. La nota crédito no es un
> rediseño de código monoparadigma: es una **operación nueva** que se añade sobre
> un diseño que **ya es multiparadigma** (resultado de la corrida `2026-07-22`,
> aplicada en este branch). Por eso la «línea base» de esta corrida es el diseño
> *tagless final* vigente, y el «después» exhibe cómo la técnica **absorbe** el
> cambio anticipado δ = «nueva operación».

## 1. Detección

- **Lenguaje y versión:** TypeScript 5 · NestJS 11 · Prisma (MySQL) · BullMQ · Axios.
- **Framework / runtime:** Node.js, arquitectura de microservicio con colas.
- **Señales OO:** interfaces de contrato (`ProviderCapabilities`), inyección de
  dependencias, entidades con identidad y encapsulación (`Invoice`, `Customer`),
  repositorios, controladores, Observer (subject).
- **Señales FP:** funciones de orquestación puras (`provider.operations.ts`),
  pipelines puros de traducción (`buildFactusRequest`, `readFactusResponse`),
  objetos de valor inmutables (`IssueResult`, `Object.freeze`), reacciones como
  HOF (`InvoiceReaction`).
- **Balance de paradigma ≈ 0.15** — código **multiparadigma efectivo** (la línea
  base ya está hibridada; no es candidato a refactor por desbalance, sino a
  **extensión** por la técnica).

### Subdominios y paradigma que gobierna (M6)

| Subdominio | Módulo | Paradigma (M6) | Rol en la nota crédito |
|---|---|---|---|
| Álgebra de proveedores | `providers/provider.interface.ts` + `provider.operations.ts` | **Híbrido** (álgebra OO + operaciones FP, M1) | Se extiende con la primitiva y la operación de nota crédito |
| Dominio | `providers/domain/` | **Híbrido** (entidad OO + VO inmutable) | Nueva entidad `CreditNote` + VO `CreditNoteResult` |
| Traducción Factus | `providers/factus/*builder,*reader` | **FP** (pipeline puro) | Nuevo builder/reader; secciones puras reutilizadas |
| Pipeline asíncrono | `invoices/` (controller·service·queue·processor) | **OO** (frontera de orquestación) | Pipeline paralelo `credit-notes/` |
| Notificación de eventos | `observers/`, `callbacks/` | Híbrido (subject OO + reacción HOF) | **Reutilizado** sin cambios |

### 1.1 Diagramas de línea base — estado «antes» (UML estándar neutro)

Fotos por ingeniería inversa, **sin** el perfil de la técnica.

**Álgebra de proveedores**
![Clases — providers (antes)](diagrams/providers/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/providers/baseline-clases.mmd)

**Dominio**
![Clases — domain (antes)](diagrams/domain/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/domain/baseline-clases.mmd)

**Traducción Factus**
![Clases — translation (antes)](diagrams/translation/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/translation/baseline-clases.mmd)

**Pipeline asíncrono (factura, referencia para el paralelo)**
![Clases — pipeline (antes)](diagrams/pipeline/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/pipeline/baseline-clases.mmd)
