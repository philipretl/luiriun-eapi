## 6. Delta de flexibilidad

Modelo de costo de evolución de **Eden & Mens (2006)**, Tabla 4.4 de `referencia/04-modelo-evaluacion.md`.
La flexibilidad se mide relativa a una **clase de pasos declarada ANTES** de medir (no se eligen tras
ver el resultado). Instrumentación: `cloc` **no está disponible** en el entorno; los LoC/clases se
estiman por conteo estático directo sobre los archivos (documentado por paso). La complejidad
ciclomática (`C^CC`) se estima por número de ramas/bucles; `t(δ)` no se cronometró (N/A — no hay
desarrollador humano ejecutando el paso en esta corrida agéntica).

### 6.1 Pasos de evolución declarados (fijados ANTES de medir)

Los tres cambios anticipados estándar (`agent.md` §5), mapeados a las tres dimensiones del modelo:

| Paso | Descripción | Dimensión (Tabla 4.4) |
|---|---|---|
| **δ₁** | Añadir un **nuevo proveedor** de facturación (p. ej. Alegra) | Extensibilidad · por **tipos** |
| **δ₂** | Añadir una **nueva operación** al contrato de proveedores (`issueCreditNote`) | Extensibilidad · por **operaciones** |
| **δ₃** | Añadir una **nueva reacción** al evento «factura procesada» (observer webhook) | Puntos de variación / modularidad |

> Nota: `δ₁` estresa el eje de **tipos** del Expression Problem; `δ₂` el eje de **operaciones**; `δ₃`
> los puntos de variación. Cubren las tres dimensiones evaluables sin solapamiento.
>
> **Revisión (2026-07-23):** el desarrollador confirmó que las **operaciones proliferarán** (ambos
> ejes del Expression Problem abiertos). Se adopta la reformulación **M1** de P6 (álgebra de
> capacidades + operaciones como funciones). Las filas de δ₂ se recalculan bajo ese diseño; la columna
> «línea base (OO)» conserva la medición del contrato monolítico previo.

### 6.2 Por métrica

#### `C¹_Classes(δ)` — clases/módulos tocados (añadidos + modificados)
| Paso | Línea base (OO) | Multiparadigma | Δ | Veredicto O-grande |
|---|---|---|---|---|
| δ₁ nuevo proveedor | 3 nuevos + 1 mod = 4 · `O(1)` | 3 nuevos + 1 mod = 4 · `O(1)` | = | `O(1) → O(1)` — **OO favorecido** (Criterio 2.2) |
| δ₂ nueva operación | 1 interfaz **mod** + \|N\| adaptadores **mod** · `O(\|N\|)` | 1 función **nueva**; 0 módulos existentes mod · `O(1)` | ↓ | **`O(\|N\|) → O(1)`** en *módulos existentes modificados* (Open/Closed) — ver §6.4 |
| δ₃ nueva reacción | 1 nuevo + 1 mod = 2 · `O(1)` | 1 nuevo + 1 mod = 2 · `O(1)` | = | `O(1) → O(1)` — empate en clases |

#### `C^LoC(δ)` — líneas tocadas (añadidas + modificadas), estimación
| Paso | Línea base | Multiparadigma | Δ |
|---|---|---|---|
| δ₁ nuevo proveedor | ~150 (clase builder imperativa + reader + provider) | ~120 (`map`/pipeline puro más corto) | **↓ ~20 %** |
| δ₂ nueva operación | ~8·\|N\| + 4 (modifica interfaz + cada adaptador) | ~3 (1 función) si compone el vocabulario; **+~8·\|N\| aditivo** solo si el payload es genuinamente divergente por proveedor | ↓ en *modificación*; = en *total* peor caso |
| δ₃ nueva reacción | ~28 (clase `@Injectable` + `name` + método + registro) | ~15 (función + registro) | **↓ ~46 %** |

#### `C^CC(δ)` — complejidad ciclomática sumada de los módulos tocados (estimación McCabe)
| Paso | Línea base | Multiparadigma | Δ |
|---|---|---|---|
| δ₁ (builder del nuevo proveedor) | bucles `for` anidados + guardas: ~CC 9 | `map` + `??`: ~CC 5 | **↓** |
| δ₂ | +1 por adaptador (rama nueva) ·\|N\| en código existente | +CC de 1 función nueva; existentes sin cambio | ↓ |
| δ₃ | clase con 1 guarda: ~CC 2 | función con 1 guarda: ~CC 2 | = |

#### `C^Add/LoC(δ)` — LoC solo de los módulos **nuevos** creados por δ
| Paso | Línea base | Multiparadigma | Δ |
|---|---|---|---|
| δ₁ | ~150 (todo el adaptador nuevo) | ~120 | ↓ |
| δ₂ | 0 (no crea módulos; **modifica** existentes) | ~3 (1 módulo-función nuevo; existentes intactos) | favorece añadir sobre modificar |
| δ₃ | ~24 (clase nueva) | ~12 (función nueva) | ↓ |

#### `t(δ)` — tiempo cronometrado
**N/A** — no hubo ejecución humana cronometrada en esta corrida (RQ-C4 mide precisión del agente, no
tiempo del desarrollador). Se deja para la fase experimental con desarrolladores.

### 6.3 Conclusión por dimensión

- **Extensibilidad (tipos) — δ₁:** ya es óptima en la línea base (`O(1)`: nueva clase + registro por
  `useFactory`). El multiparadigma **no cambia la clase asintótica**; solo reduce LoC/CC **dentro**
  del nuevo adaptador al escribir su traducción como pipeline puro. Δ **positivo pero acotado**.
- **Extensibilidad (operaciones) — δ₂:** *(revisado)* con el desarrollador confirmando que las
  operaciones **proliferarán**, se abren **ambos** ejes del Expression Problem y la Tabla 4.1 indica el
  enfoque **híbrido (álgebra de objetos / tagless final, M1)**. Bajo la reformulación de P6, añadir una
  operación es **una función nueva** que interpreta el álgebra de capacidades; **los proveedores
  existentes no se modifican**. El costo de Eden & Mens (módulos en la diferencia simétrica de código
  **modificado**) pasa de `O(|N|)` a `O(1)`: es una mejora **asintótica real** en el eje de
  operaciones y restablece Open/Closed que el contrato monolítico rompía.
  - **Matiz honesto:** si una operación exige un *mapeo de payload genuinamente divergente por
    proveedor* (p. ej. la nota crédito tiene forma distinta en Factus vs Alegra), ese mapeo sigue
    siendo `O(|N|)` en LoC **añadidas** — pero **aditivas** (nuevas funciones `toRequest`/`fromResponse`
    específicas), nunca modificaciones de operaciones existentes. La colapsada a `O(1)` aplica al
    **código existente tocado**, no necesariamente al total de LoC nuevas del peor caso.
- **Puntos de variación / modularidad — δ₃ y traducción:** aquí está la ganancia real. Convertir el
  ETL en pipeline puro (P1/P3), los objetos de valor en inmutables (P2) y los observers en HOF (P5)
  reduce LoC y CC por módulo y hace las reglas de negocio (R1) visibles y testeables sin efectos.
  Δ **positivo** en modularidad y configurabilidad (no asintótico, sí en constante).

### 6.4 Veredicto global

*(Revisado tras confirmar que las operaciones proliferarán — 2026-07-23.)*

**δ₂ pasa de `O(|N|)` a `O(1)` en el costo de modificación de código existente** (Eden & Mens:
módulos en la diferencia simétrica de lo *modificado*), gracias a la reformulación M1 de P6 (álgebra
de capacidades + operaciones como funciones). Es la ganancia **asintótica** principal, y solo se
declara **porque** el desarrollador confirmó que el eje de operaciones crecerá: si hubiera sido
estable, forzar el álgebra no habría estado justificado (por eso la técnica exige declarar la clase de
cambios *antes*). Se mantiene el **matiz honesto**: el mapeo de payloads divergentes por proveedor
sigue siendo `O(|N|)` en LoC **aditivas** (no modificaciones).

Los demás pasos:
- **δ₁ (tipos):** ya era `O(1)` en OO; el multiparadigma no cambia la clase, solo reduce LoC/CC dentro
  del nuevo adaptador (pipeline puro). Δ acotado.
- **δ₃ y transformación (puntos de variación / modularidad):** ganancia **de constante** — pipelines
  puros (P1/P3), objetos de valor inmutables (P2), observers como HOF (P5) reducen LoC y CC por módulo
  y hacen las reglas de negocio (R1) visibles y testeables.

**Conclusión:** aplicada a un diseño OO ya bien formado, la técnica deja intactas —correctamente— las
fronteras OO (contexto, entidad, orquestación, cola) y aporta (i) una mejora **asintótica** puntual en
el eje de operaciones del contrato de proveedores (`O(|N|)→O(1)` en modificación) una vez declarada su
proliferación, y (ii) mejoras **de constante** en modularidad, seguridad y configurabilidad. El delta
es real y honesto, con su matiz explícito; la contribución metodológica principal sigue siendo la
**trazabilidad criterio→decisión** que justifica cada cambio y cada no-cambio, y la **dependencia del
resultado respecto a la clase de cambios declarada de antemano** (δ₂ solo mejora porque se declaró que
las operaciones crecerían).
