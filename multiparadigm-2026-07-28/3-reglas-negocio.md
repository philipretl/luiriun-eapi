## 3. Reglas de negocio

Reglas que la integración con Matias hace explícitas (algunas estaban implícitas o resueltas del lado de Factus).

| # | Regla (lenguaje natural) | Ubicación | Mezcla con mecánica | Paradigma sugerido | Por qué |
|---|---|---|---|---|---|
| R-01 | **Numeración**: cada documento Matias necesita resolución + prefijo + consecutivo; el consecutivo es único y creciente por (tenant, tipo, prefijo). | `matias/matias-consecutive.service.ts`, `matias.provider.ts#toRequest` | Media (efecto persistente + regla de unicidad) | **OO con estado** (identidad + efecto atómico) | Es un recurso con identidad y ciclo de vida; requiere atomicidad transaccional. No es una transformación pura. |
| R-02 | **Cálculo de montos DIAN**: `line_extension = q·p·(1−desc)`; `IVA = base·%`; totales legales = Σ líneas. Redondeo a 2 decimales por línea. | `matias/matias-totals.ts` | Baja (aislada en funciones puras) | **FP puro** | Transformación determinista entrada→salida; sin identidad ni efecto. Ideal para composición y pruebas. |
| R-03 | **Defaults de pago**: si no hay detalles de pago, se asume contado/efectivo por el total pagadero. | `matias/matias-sections.ts#buildPayments`, `factus/factus-sections.ts` | Baja | **FP puro** | Regla de valor por defecto, sin estado. Reutilizada entre factura y nota crédito. |
| R-04 | **Referencia de corrección**: la nota crédito referencia la factura corregida (número + fecha + CUFE) y transporta el concepto de corrección DIAN. | `matias/matias-credit-note.builder.ts`, `domain/credit-note.entity.ts` | Baja | **FP puro** sobre entidad OO | La cabecera propia de la NC se arma por composición; la entidad canónica gana dos campos de referencia opcionales. |

**Observación clave (impedancia).** Factus resuelve R-01 y R-02 **en su servidor**; Matias las delega al cliente. La técnica indica encapsular cada una en el paradigma que la gobierna y **dentro del adaptador Matias**, para no contaminar el núcleo ni a Factus (modularidad, Criterio 3.1).
