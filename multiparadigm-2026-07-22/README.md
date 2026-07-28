# Multiparadigma — 2026-07-22

> Alcance: `src/` de **luriun-eapi** (microservicio NestJS de facturación electrónica) ·
> Lenguaje: TypeScript 5 (NestJS 11, Prisma, BullMQ) · Estado: **aplicado y verificado** (P1–P6 en el
> working tree; `tsc`/`jest`/`nest build` en verde; sin commit) · `/multiparadigm`
> Rama: `refactor/oo-baseline-pre-multiparadigma` (era la línea base OO; las propuestas están aplicadas
> como diff revisable, sin commit).

## Qué se analizó

| Módulo (subdominio) | Paradigma que gobierna (M6) | Detección |
|---|---|---|
| `providers/` — adaptadores de proveedor (Strategy/Adapter) | OO (límite arquitectónico) | [1-deteccion](1-deteccion.md) |
| `providers/domain/` — entidad + objetos de valor | Híbrido (entidad OO + valores) | [1-deteccion](1-deteccion.md) |
| `providers/factus/*builder,*reader` — traducción (ETL) | **FP** candidato (pipeline puro) | [1-deteccion](1-deteccion.md) |
| `observers/` — notificación de eventos (Observer) | OO (frontera de orquestación) | [1-deteccion](1-deteccion.md) |

## Qué se encontró (resumen)

- **Balance de paradigma ≈ 0.70** → código **monoparadigma OO** (deliberado; es la línea base del estudio).
- Patrones detectados: **6** (Strategy/Context, Adapter, Observer, Template Method, Factory, ETL imperativo).
- Reglas de negocio implícitas: **8**.
- Propuestas: **6** — 4 autónomas · 2 guiadas (P5, P6 **resueltas** por el desarrollador el 2026-07-23).
- **Delta honesto (revisado):** mejoras **de constante** en modularidad, inmutabilidad y puntos de
  variación (P1–P5); y una mejora **asintótica** `O(|N|)→O(1)` en el costo de *modificar* código
  existente al añadir operaciones al contrato de proveedores (P6, tagless final), declarada **porque**
  el desarrollador confirmó que las operaciones proliferarán. Matiz: el mapeo de payloads divergentes
  por proveedor sigue siendo `O(|N|)` en LoC aditivas.

## Diagramas (línea base)

- providers — ![clases](diagrams/providers/baseline-clases.svg)
- domain — ![clases](diagrams/domain/baseline-clases.svg)
- observers — ![clases](diagrams/observers/baseline-clases.svg) · ![secuencia](diagrams/observers/baseline-secuencia.svg)
- translation — ![clases](diagrams/translation/baseline-clases.svg)

## Qué se piensa hacer

Ver [tasks.md](tasks.md). Las dos decisiones guiadas (P5, P6) ya fueron **resueltas** por el
desarrollador; las 6 propuestas siguen en `⏳ pendiente` de **aplicación**. Secuencia recomendada:
Bloque A (P1–P4, bajo riesgo) · Bloque B (P5, moderado) · Bloque C (P6, alcance grande — contrato
público, migración por pasos). Nada se aplica al working tree hasta la aprobación (auditoría
universal, `agent.md` §4).

**Render de diagramas:** los 7 `.svg` se generaron con `@mermaid-js/mermaid-cli`. Para regenerarlos:
`bash .claude/skills/multiparadigm/scripts/render-mmd.sh multiparadigm-2026-07-22`.

## Índice

1. [Detección](1-deteccion.md) · 2. [Patrones](2-patrones.md) · 3. [Reglas](3-reglas-negocio.md)
4. [Aplicación](4-aplicacion.md) · 5. [Refactorización](5-refactorizacion.md)
6. [Delta](6-delta-flexibilidad.md) · 7. [Métricas](7-metricas-proceso.md) · 8. [Bibliografía](8-bibliografia.md)
