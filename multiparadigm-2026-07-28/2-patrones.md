## 2. Patrones detectados

| # | Patrón (catálogo) | Ubicación | Forma actual | Tensión (Expression Problem, etc.) | Mec. |
|---|---|---|---|---|---|
| P-01 | Álgebra de operaciones (tagless-final) | `providers/provider.interface.ts`, `providers/provider.operations.ts` | Híbrida (interfaz OO + operaciones FP) | **Expression Problem**: eje de operaciones cerrado a modificación (se añaden funciones), eje de tipos abierto (se añaden proveedores). Matias ejercita el **eje de tipos**. | M1 |
| P-02 | Adaptador de proveedor | `providers/factus/factus.provider.ts` (+ nuevo `matias/matias.provider.ts`) | OO (clase con estado: http, caché) que delega en funciones puras | Ninguna nueva; el adaptador aísla el SDK/HTTP del dominio | M2 |
| P-03 | Objeto de Valor inmutable | `domain/issue-result.ts`, `domain/credit-note-result.ts` | FP (`Object.freeze`, solo lectura) | — | M3 |
| P-04 | Entidad de dominio con identidad | `domain/invoice.entity.ts`, `domain/credit-note.entity.ts` | OO (getters, factoría `fromDto`, `setNumberingRange`) | — | M2 |
| P-05 | Pipeline puro de traducción | `factus/factus-request.builder.ts`, `factus/factus-sections.ts` (+ `matias/matias-*.ts`) | FP (composición de funciones referencialmente transparentes) | El nuevo cálculo de montos de Matias es un pipeline puro adicional | M4 |

**Nota sobre el Expression Problem.** El diseño ya resuelve la tensión clásica: *añadir una operación* = una función nueva en `provider.operations.ts` (sin tocar proveedores); *añadir un proveedor* = un nuevo tipo que implementa el álgebra (sin tocar operaciones). Esta corrida es la **prueba empírica del segundo eje**: Matias entra como nueva *álgebra-instancia*.
