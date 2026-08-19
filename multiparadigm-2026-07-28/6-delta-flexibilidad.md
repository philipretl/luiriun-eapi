## 6. Delta de flexibilidad

Modelo: costo de evolución de **Eden & Mens (2006)** (Tabla 4.4). Los pasos se declaran **antes** de medir.

### 6.1 Pasos de evolución declarados (fijados ANTES de medir)

- **δ1 — nueva operación** sobre todos los proveedores (p. ej. consulta de estado unificada).
- **δ2 — nuevo tipo/proveedor** (integrar Matias API) ← *el cambio ejecutado en esta corrida*.
- **δ3 — nueva variante** de dato (referencia de corrección en la nota crédito).

> Nota de honestidad metodológica: la **línea base** de esta corrida ya incorpora el álgebra tagless-final (fruto de corridas previas 2026-07-22/23). Por tanto NO se compara «switch monolítico vs álgebra»; se mide el costo de δ2 **dentro del diseño ya multiparadigma** y se contrasta con el costo que tendría en un diseño monolítico hipotético (columna «Monolítico ref.») para situar el veredicto asintótico.

### 6.2 Por métrica

**C¹_Classes(δ) — módulos/archivos existentes modificados:**

| Paso | Monolítico ref. | Multiparadigma (actual) | Δ | Veredicto O-grande |
|---|---|---|---|---|
| δ1 nueva operación | O(\|P\|) proveedores tocados | **1** (solo `provider.operations.ts`) | −(\|P\|−1) | **O(\|P\|) → O(1)** |
| δ2 nuevo proveedor | O(\|Op\|) operaciones con `switch` tocadas | **1** (registro; +N archivos nuevos) | −(\|Op\|−1) | **O(\|Op\|) → O(1)** |
| δ3 nueva variante campo | O(\|P\|) mapeos tocados | **1** (solo el builder que lo usa) | −(\|P\|−1) | **O(\|P\|) → O(1)** |

**C^LoC(δ) — LoC modificadas en código existente (medido en esta corrida para δ2):**

| Paso | Multiparadigma | Detalle |
|---|---|---|
| δ2 | **2 LoC modificadas** + ~700 LoC **añadidas** (aditivas, módulo nuevo + tests) | El único cambio en código existente del núcleo es el array del factory y su `inject`. |

**C^Add/LoC(δ) — proporción añadido vs modificado (δ2):** ≈ **99.7% añadido / 0.3% modificado**. La evolución es casi puramente *additiva* (Open/Closed satisfecho en el eje de tipos).

**C^CC(δ) — complejidad ciclomática introducida en el núcleo:** **0** (no se añadieron ramas condicionales en operaciones/contexto; el `switch(provider)` que un diseño monolítico exigiría **no existe**).

### 6.3 Conclusión por dimensión

- **Extensibilidad:** el nuevo proveedor entra con 2 LoC en el núcleo. Δ **positivo alto** — se confirma O(1) en el eje de tipos.
- **Modularidad:** toda la impedancia de Matias (numeración con estado, cálculo de montos, mapeo de códigos, PAT) queda **encapsulada** en `matias/*`; Factus y el núcleo intactos. Δ **positivo** (no hay fuga de responsabilidades).
- **Puntos de variación:** +1 punto controlado y explícito (2 campos opcionales de referencia en la NC canónica; defaults de código configurables por `.env`). Δ **positivo, medido**: la variación es localizada y opcional, no una ramificación transversal.

### 6.4 Veredicto

δ2 (el objetivo de la corrida) se resuelve en **O(1)** de modificación sobre el núcleo, frente al **O(|Op|)** de un diseño monolítico con `switch` por operación. No se degradó ninguna otra dimensión: la complejidad del núcleo se mantiene constante (C^CC = 0 añadida) y la nueva complejidad vive, aislada y puramente funcional, en el adaptador. **La flexibilidad no baja en ninguna dimensión.**
