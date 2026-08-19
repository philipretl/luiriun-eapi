# Multiparadigma — 2026-07-28

> Alcance: `src/providers/*` (núcleo del álgebra de proveedores) + nuevo módulo `src/providers/matias/*` · Lenguaje: TypeScript (NestJS 11) · Estado: **aplicado** (con aprobación por 4 decisiones guiadas) · /multiparadigm

## Qué se analizó

- **providers (núcleo)** — álgebra de capacidades / Expression Problem — [detección](1-deteccion.md)
- **matias (nuevo adaptador)** — traducción dominio↔proveedor + numeración + cálculo de montos — [detección](1-deteccion.md)

## Qué se encontró (resumen)

- Patrones: 5 (álgebra tagless-final, adaptador, VO inmutable, entidad OO, pipeline puro)
- Reglas de negocio: 4 (numeración, cálculo de montos DIAN, defaults de pago, referencia de corrección)
- Propuestas: 6 (4 autónomas · 2 guiadas) · Aceptación en auditoría: 6/6

## Decisiones guiadas resueltas con el desarrollador (auditoría previa)

| # | Pregunta | Decisión |
|---|---|---|
| G1 | Autenticación Matias | **PAT estático** (`MATIAS_ACCESS_TOKEN`) |
| G2 | Numeración (resolution/prefix/número) | **resolución+prefijo por `.env`; consecutivo lo lleva el micro** (tabla `matias_consecutives`, atómico) |
| G3 | Mapeo de códigos DIAN→Matias | **passthrough + defaults de sandbox** (mapeo fino diferido) |
| G4 | Cálculo de montos | **el adaptador Matias los calcula (FP puro)**, sin tocar núcleo ni Factus |

## Diagramas

- providers — línea base (Factus solo): ![clases](diagrams/providers/baseline-clases.svg)
- providers — después (Factus + Matias, con perfil): ![clases](diagrams/providers/after-clases.svg)

## Estado de la aplicación (verificación de preservación de comportamiento)

- `npx nest build` → **OK**
- `npx jest` → **27/27 tests** (22 previos intactos + 5 nuevos de Matias)
- `npx eslint src/providers/matias/**` → **limpio**
- Prisma: cliente regenerado. **Pendiente en tu entorno**: aplicar la tabla nueva con la DB arriba:
  `pnpm prisma db push` (o `pnpm prisma migrate dev --name matias_consecutives`). SQL de referencia en [tasks.md](tasks.md).

## Diagramas — render

**Paridad de diagramas:** **1/1** módulo intervenido con «después» (providers), `.mmd` **y** `.svg` renderizados para baseline y after (mermaid-cli). Para regenerarlos:

```bash
npx -y @mermaid-js/mermaid-cli -i multiparadigm-2026-07-28/diagrams/providers/baseline-clases.mmd -o multiparadigm-2026-07-28/diagrams/providers/baseline-clases.svg
npx -y @mermaid-js/mermaid-cli -i multiparadigm-2026-07-28/diagrams/providers/after-clases.mmd    -o multiparadigm-2026-07-28/diagrams/providers/after-clases.svg
```

## Índice

1. [Detección](1-deteccion.md) · 2. [Patrones](2-patrones.md) · 3. [Reglas](3-reglas-negocio.md)
4. [Aplicación](4-aplicacion.md) · 5. [Refactorización](5-refactorizacion.md)
6. [Delta](6-delta-flexibilidad.md) · 7. [Métricas](7-metricas-proceso.md) · 8. [Bibliografía](8-bibliografia.md)
