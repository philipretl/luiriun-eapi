## 1. Detección

### 1.0 Lenguaje, framework y runtime
- **Lenguaje:** TypeScript 5 (target ES estándar, `strict`).
- **Framework:** NestJS 11 (DI por decoradores, módulos), Prisma (persistencia), BullMQ (colas),
  Axios (HTTP a Factus), `nestjs-i18n` (mensajes).
- **Runtime:** Node.js. Arquitectura: microservicio de facturación electrónica (emite facturas ante
  un proveedor externo — Factus/DIAN — de forma asíncrona por cola, con Observer + callback firmado).

### 1.1 Balance de paradigma (detectores de `02-perfil-uml.md`)

Conteo de proxies (estático sobre el texto; aproximado):

| Señales OO (≈34) | Ev. | Señales FP (≈6) | Ev. |
|---|---|---|---|
| Interfaces / contratos | `IInvoiceProvider`, `IInvoiceObserver`, `IInvoiceRepository` | Inmutabilidad parcial (`readonly`) | `Tax`, `Customer`, `InvoiceItem`, `Invoice` (campos) |
| Clases con encapsulación + getters/setters | ~14 clases de dominio y servicio | Unión discriminada (ADT ligero) | `status: 'ISSUED' \| 'FAILED'` |
| Patrones GoF | Strategy/Context, Observer, Template Method, Adapter, Factory | HOF / lambdas como estrategia | **ausente** (bucles `for` imperativos deliberados) |
| Herencia / polimorfismo de subtipo | jerarquía `InvoiceEmail` | Pattern matching / `unapply` | ausente |
| Identidad estable de objeto | `Invoice` (entidad), conexiones/servicios | Mónadas explícitas (`Option`/`Result`) | ausente (se usa `IssueResult` propio) |
| Estado mutable encapsulado | `IssueResult` (cascada de setters), caché `salesRangeId` | Composición de funciones | ausente |

```
Balance = |34 − 6| / (34 + 6) = 28 / 40 ≈ 0.70
```

- **Interpretación:** `Balance ≈ 0.70` → **monoparadigma OO** (justo en el umbral de candidatura a
  hibridación). Es un resultado **esperado y deliberado**: esta rama es la *línea base OO congelada*
  del estudio de caso. La detección **no emite veredicto** «OO malo»: el balance alto solo señala que
  ciertas señales FP **servirían al dominio** en subdominios concretos (traducción ETL, objetos de
  valor, puntos de variación), que se identifican abajo.

### 1.2 Subdominios y paradigma que los gobierna (principio rector M6)

| Subdominio | Naturaleza | Paradigma (M6) | Criterio (Tabla 4.1) |
|---|---|---|---|
| `providers/` (contexto + contrato + adaptador) | Límite arquitectónico, contratos, DI | **OO** | 3.1 (límites), 2.2 (nuevos tipos = proveedores) |
| `providers/domain/Invoice` | Entidad con identidad y ciclo de vida | **OO** | 1.1 (identidad) |
| `providers/domain/{Customer,Item,Tax,PaymentDetail,IssueResult,StatusResult}` | Valores informativos sin identidad | **FP** (valor inmutable) | 1.1 (valor) |
| `providers/factus/*request.builder`, `*response.reader` | Transformación de datos (ETL) | **FP** (pipeline puro) | 1.2, 2.2 (M4) |
| `observers/` (subject + observers) | Fan-out de eventos, orquestación | **OO** (frontera); variación puntual → FP | 3.1, 2.1 (M4/M5) |
| `observers/email/InvoiceEmail` | Renderizado puro (Template Method) | Híbrido (OO estable, cuerpo puro) | 3.1 |
| `invoices/` (service, processor) | Orquestación, cola, estado de emisión | **OO** | 3.1, 1.1 |

### 1.3 Diagramas de línea base — estado «antes» (obligatorio)

UML **estándar neutro**, obtenido por ingeniería inversa **sin el perfil de la técnica** (sin
`«pure»`, `«ValueObject»`, `{immutable}`, reglas R*, mecanismos M* ni O-grande). El perfil aparece
solo en el «después» (Fase 5); su aparición es parte del delta.

#### Providers — Strategy/Context + Adapter
![Clases — providers (antes)](diagrams/providers/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/providers/baseline-clases.mmd)

#### Dominio — entidad + objetos de valor
![Clases — domain (antes)](diagrams/domain/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/domain/baseline-clases.mmd)

#### Observers — patrón Observer + Template Method
![Clases — observers (antes)](diagrams/observers/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/observers/baseline-clases.mmd)

Secuencia de emisión (cola → proveedor → subject → observers → callback):
![Secuencia — observers (antes)](diagrams/observers/baseline-secuencia.svg)
Fuente: [`baseline-secuencia.mmd`](diagrams/observers/baseline-secuencia.mmd)

#### Traducción (ETL) — builder/reader imperativos
![Clases — translation (antes)](diagrams/translation/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/translation/baseline-clases.mmd)
