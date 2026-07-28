# Multiparadigma — 2026-07-23

> Alcance: operación **nota crédito** para el provider **Factus**
> (`POST /v2/credit-notes/validate`) · Lenguaje: TypeScript 5 (NestJS 11, Prisma,
> BullMQ) · Estado: **aplicado y verificado** (P1–P7 en el working tree;
> `build`/`lint`/`test` 21/21 en verde; sin commit) · `/multiparadigm` ·
> Rama: `fature/nota-credito-multiparadimg`
> Modo: **componentes nuevos** (guía §5) sobre una base que ya es multiparadigma.

## Qué se analizó

| Módulo (subdominio) | Paradigma que gobierna (M6) | Detección |
|---|---|---|
| `providers/` — álgebra + operaciones (tagless final) | Híbrido (M1) | [1-deteccion](1-deteccion.md) |
| `providers/domain/` — entidad + objetos de valor | Híbrido (OO + VO) | [1-deteccion](1-deteccion.md) |
| `providers/factus/*builder,*reader` — traducción | **FP** (pipeline puro) | [1-deteccion](1-deteccion.md) |
| `invoices/` → `credit-notes/` — pipeline asíncrono | OO (frontera de orquestación) | [1-deteccion](1-deteccion.md) |
| `observers/`, `callbacks/` — notificación | Híbrido (reutilizado) | [1-deteccion](1-deteccion.md) |

## Qué se encontró (resumen)

- **Balance de paradigma ≈ 0.15** → multiparadigma efectivo (la base ya está hibridada).
- Patrones detectados: **7** (tagless final, object algebra, strategy/context, pipeline, almost-compositional, observer HOF, value object).
- Reglas de negocio de nota crédito: **7** (R2.1–R2.6 + R1 compartida).
- Propuestas: **7** (P1–P7) — 5 autónomas · 2 guiadas (G1, G2 **resueltas**).
- **Delta honesto:** salto `O(|N|)→O(1)` en la **orquestación** de la operación
  nueva (no se toca `issueInvoice` ni proveedores existentes). La **traducción**
  por proveedor permanece `O(|N|)` aditiva (dominio irreducible). Sin degradación.

## Diagramas (línea base)

- providers — ![clases](diagrams/providers/baseline-clases.svg)
- domain — ![clases](diagrams/domain/baseline-clases.svg)
- translation — ![clases](diagrams/translation/baseline-clases.svg)
- pipeline — ![clases](diagrams/pipeline/baseline-clases.svg)

**Paridad de diagramas:** 4/4 módulos intervenidos con «después». Render SVG: 8/8 ✅.

## Qué se piensa hacer

Ver [tasks.md](tasks.md). Las 7 propuestas están `🚀 aplicada` (aprobadas el
2026-07-23). Ya corrido: `prisma generate`, `pnpm build`, `pnpm lint:check`,
`pnpm test` (21/21). **Pendiente para el desarrollador:** la migración de BD
(`pnpm prisma migrate dev` / `db push`) — el agente no la ejecuta contra la BD.

## Índice

1. [Detección](1-deteccion.md) · 2. [Patrones](2-patrones.md) · 3. [Reglas](3-reglas-negocio.md)
4. [Aplicación](4-aplicacion.md) · 5. [Refactorización](5-refactorizacion.md)
6. [Delta](6-delta-flexibilidad.md) · 7. [Métricas](7-metricas-proceso.md) · 8. [Bibliografía](8-bibliografia.md)
