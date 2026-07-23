# 04 — Modelo de evaluación de flexibilidad (§4.5)

> Fuente de verdad para la **Fase 6**. El modelo se adopta del marco de **complejidad de
> evolución** (*evolution complexity*) de Eden & Mens (2006) y se complementa con las
> restricciones arquitectónicas independientes del paradigma de Kallel et al. (2018).
>
> **No inventes métricas.** Solo las de este documento. En particular, **no** uses agregados
> ponderados ad hoc (tipo «Flex-Score»): no forman parte de la técnica.

---

## Idea central

La flexibilidad **no es absoluta**: es relativa a una **clase de cambios declarada de
antemano**. Esa clase se llama **paso de evolución** y se formaliza como una tupla de cuatro
elementos:

> (problema original, problema modificado, implementación que satisface el original,
> implementación que satisface el modificado).

Medir la flexibilidad se reduce a medir el **costo de transformar** la primera implementación en
la segunda: cuántos módulos cambian, ponderando cada módulo por una métrica de complejidad.

**Forma genérica del costo de evolución:**

```
C^μ_Modules(δ) = Σ_m μ(m)
```

donde la suma corre sobre los módulos `m` en la **diferencia simétrica** entre la implementación
previa y la ajustada que resuelve el paso `δ`, y `μ` es una métrica de complejidad (LoC,
complejidad ciclomática, etc.). La granularidad de *Modules* se fija a **clase, función o
paquete** según convenga.

---

## Tabla 4.4 — Batería de métricas de costo de evolución

| Métrica | Definición | Instrumentación |
|---|---|---|
| `C¹_Classes(δ)` | Nº de clases añadidas, eliminadas o modificadas por `δ` (peso uniforme) | Diff entre commits de la implementación previa y ajustada; conteo de archivos cambiados |
| `C^LoC_Modules(δ)` | Líneas de código tocadas por `δ`, sumadas sobre los módulos modificados | Estadísticas de `diff` (insertions y deletions) por archivo (cloc) |
| `C^CC_Modules(δ)` | Suma de la complejidad ciclomática (McCabe) de los módulos tocados por `δ` | Análisis estático sobre el lenguaje destino (Lizard, SonarQube o equivalente) |
| `C^Add/LoC_Modules(δ)` | LoC **solo** de los módulos nuevos creados por `δ` | Diff filtrado a archivos creados, ponderado por LoC del módulo |
| `t(δ)` | Tiempo cronometrado de ejecución del paso `δ` por el desarrollador | Cronómetro; mediana sobre repeticiones cuando aplique |

---

## Interpretación asintótica (notación O-grande)

Los valores se interpretan en términos de complejidad asintótica:

- **Paso fácil** → su costo **no crece** con el tamaño de la implementación: constante `O(1)`.
- **Paso difícil** → crece linealmente `O(|N|)` respecto a un subconjunto relevante `N` (p. ej.
  el nº de tipos de datos del dominio o el nº de operaciones existentes).

> La técnica multiparadigma se considera **ventajosa** cuando, sobre los pasos declarados de
> antemano, **desplaza pasos de `O(|N|)` a `O(1)`** sin degradar el costo de los demás pasos.

**El agente reporta explícitamente** cuándo un mismo paso pasa de complejidad lineal a constante
entre la línea base y el diseño multiparadigma (p. ej. cuando agregar una operación deja de
requerir modificar cada tipo de documento).

---

## Dimensiones bajo evaluación

Cada dimensión tiene su **clase de pasos de evolución** asociada:

| Dimensión | Clase de pasos de evolución |
|---|---|
| **Extensibilidad** | Pasos que introducen un tipo del dominio o una operación sobre los tipos existentes |
| **Modularidad** | Pasos que redefinen un límite arquitectónico o redistribuyen responsabilidades entre módulos |
| **Puntos de variación** (configurabilidad) | Pasos que reemplazan un algoritmo o introducen un criterio puntual |

> Nota de la tesis: la flexibilidad aparece nombrada explícitamente en solo 16 de 68 estudios
> del corpus, frente a modularidad (47), extensibilidad (42) y reusabilidad (25). Por eso se mide
> a través de estas tres dimensiones concretas y verificables, no como constructo abstracto.

---

## Procedimiento (declaración previa obligatoria)

1. **Declarar antes de medir** el conjunto de pasos de evolución (Eden & Mens: la flexibilidad
   solo es comparable si la clase de cambios se fija con anterioridad). Elegir los pasos para
   cubrir las cuatro dimensiones de la Tabla 4.1.
2. Obtener las **dos versiones** a comparar: la **línea base** (diseño de partida congelado) y el
   **diseño multiparadigma**. Ambas comparten lenguaje, suite de pruebas y comportamiento
   observable.
3. **Aplicar cada paso sobre cada versión** y registrar, por combinación paso × versión, las
   métricas de la Tabla 4.4 y el tiempo de implementación.
4. Reportar una **tabla por métrica** (pasos en filas, versiones en columnas) con la diferencia
   relativa frente a la línea base, y anotar en O-grande los pasos que cambian de clase de
   complejidad.

**Instrumentación estándar del ecosistema:** `cloc` y análisis estático del lenguaje destino
(p. ej. TypeScript). Documentar el mapeo catálogo → construcción del lenguaje cuando haya
equivalentes no triviales (uniones discriminadas para ADT, interfaces + genéricos para type
classes, codificaciones explícitas para álgebras de objetos).

---

## Ejemplo de tabla de reporte (Fase 6)

**Métrica `C¹_Classes(δ)` — clases tocadas por paso:**

| Paso | Descripción | Dimensión | Línea base | Multiparadigma | Δ | Veredicto |
|---|---|---|---|---|---|---|
| δ₁ | Nuevo tipo de documento | Extensibilidad por tipos | `O(1)` (n clases) | `O(1)` | = | OO favorecido |
| δ₂ | Nueva operación sobre tipos existentes | Extensibilidad por operaciones | `O(|N|)` | `O(1)` | ↓ | **FP: O(|N|)→O(1)** |
| … | … | … | … | … | … | … |

Repetir para `C^LoC`, `C^CC`, `C^Add/LoC` y `t(δ)`. Concluir por dimensión y global, siempre con
deltas honestos.
