# Propuestas y estado

| # | Propuesta | Módulo · archivo | Modo | Criterio (Tabla 4.1) | Estado |
|---|---|---|---|---|---|
| P1 | Registrar Matias como 2.ª álgebra-instancia sin tocar el núcleo | `providers/providers.module.ts`, `matias/matias.provider.ts` | autónoma | 2.2 híbrido (Expression Problem, eje de tipos) | 🚀 aplicada |
| P2 | Traducción pura dominio→Matias (factura/NC + secciones compartidas) | `matias/matias-request.builder.ts`, `matias-credit-note.builder.ts`, `matias-sections.ts` | autónoma | 3.1 modularidad · 2.1 datos/comportamiento | 🚀 aplicada |
| P3 | Cálculo de montos DIAN como funciones puras (R-02) | `matias/matias-totals.ts` | autónoma (G4) | 1.2 transformación sin identidad | 🚀 aplicada |
| P4 | Lectura de respuesta → VO inmutable (CUFE/CUDE, URLs) | `matias/matias-response.reader.ts`, `matias-credit-note.reader.ts` | autónoma | 1.1 valor sin identidad | 🚀 aplicada |
| P5 | Numeración persistida y atómica del consecutivo (R-01) | `matias/matias-consecutive.service.ts`, `prisma/schema.prisma` | guiada (G2) | 1.1 identidad/ciclo de vida | 🚀 aplicada |
| P6 | Autenticación PAT + config/env + extensión mínima de la NC canónica | `matias/matias-auth.service.ts`, `config/*`, `domain/credit-note.entity.ts`, `dto/create-credit-note.dto.ts` | guiada (G1, G3) | 2.3 aislamiento dependencia · 3.1 modularidad | 🚀 aplicada |

- [x] **P1–P6** — aplicadas al working tree. Build + 27 tests + lint verificados.

## Pendiente operativo (requiere tu entorno con la DB arriba)

Aplicar la tabla `matias_consecutives`:

```bash
pnpm prisma db push        # o: pnpm prisma migrate dev --name matias_consecutives
```

SQL de referencia (MySQL):

```sql
CREATE TABLE `matias_consecutives` (
  `id` VARCHAR(191) NOT NULL,
  `tenantId` VARCHAR(191) NOT NULL,
  `documentType` VARCHAR(191) NOT NULL,
  `prefix` VARCHAR(191) NOT NULL,
  `current` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `matias_consecutives_tenantId_documentType_prefix_key`(`tenantId`, `documentType`, `prefix`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Configuración mínima en `.env` para usar Matias

```
DEFAULT_INVOICE_PROVIDER=matias        # o provider:"matias" por request; Factus sigue disponible
MATIAS_ACCESS_TOKEN=<PAT>
MATIAS_INVOICE_RESOLUTION=<resolución DIAN de factura>
MATIAS_INVOICE_PREFIX=FEV
MATIAS_CREDIT_NOTE_RESOLUTION=<resolución DIAN de nota crédito>
MATIAS_CREDIT_NOTE_PREFIX=NC
```
