# 02 — Perfil UML ligero y detectores de paradigma (§4.3)

> Perfil que extiende los diagramas de clases y secuencia de UML mediante **estereotipos**
> `<<...>>` y **valores etiquetados** `{...}`. No modifica el metamodelo de UML, por lo que
> mantiene compatibilidad con herramientas estándar. Continúa las extensiones funcionales de
> Heinzl & Schreibmann (2018) y responde a la carencia de notación señalada por Motara (2021).
>
> El agente usa estos estereotipos **solo en el «después»**: en la **Fase 5 (intervención)** los
> anota como comentarios sobre las clases/funciones del código refactorizado, para dejar visibles
> las decisiones de diseño. La **línea base** de la Fase 1 («estado antes») se dibuja en **UML
> estándar neutro, sin este perfil**: así la foto inicial no queda sesgada por la lente de la
> técnica y el contraste antes/después hace **visible la variación** — la aparición misma de estos
> estereotipos es parte del delta.

---

## Extensiones base para el diagrama de clases (Tabla 4.2)

| Concepto funcional | Notación | Descripción |
|---|---|---|
| Inmutabilidad | `{immutable}` | Etiqueta sobre clase o atributo: el estado no cambia tras la instanciación |
| Función pura | `<<pure>>` | Estereotipo sobre método: transparencia referencial; sin lectura ni escritura de estado global |
| Objeto de valor | `<<ValueObject>>` | Estereotipo sobre clase: igualdad por valor, no por referencia; debe ser inmutable |
| Función de orden superior | firma `(T) -> R` | La firma flecha indica que el parámetro es **comportamiento**, no datos |

**Ejemplos:** `Coordenada {immutable}` con atributos `x, y` que no cambian; su método
`distancia(otra): Real <<pure>>` garantiza transparencia referencial; `Dinero <<ValueObject>>`
se compara por valor; `ordenar(comparador: (T, T) -> Entero)` declara por la firma flecha que el
parámetro inyectado es comportamiento.

## Estereotipos adicionales de clase (derivados del corpus)

| Estereotipo | Sobre | Significado | Ancla |
|---|---|---|---|
| `<<algebra>>` | interfaz | Factory genérica que combina creación con interpretación; resuelve el Expression Problem sin métodos `accept` | Oliveira & Cook 2012; Oliveira 2015 |
| `<<var>>` | atributo | Variable mutable observable que sirve de fuente para *signals* | Salvaneschi 2017 |
| `<<signal>>` | atributo | Variable cuyo valor se actualiza automáticamente cuando cambian sus dependencias declarativas | Salvaneschi 2017 |
| `<<typeclass>>` | interfaz | Interfaz implementable **retroactivamente** (como *type classes* de Haskell); dynamic dispatch sin acoplar la jerarquía OO | JavaGI (Wehr et al.) |
| `<<extractor>>` | método | Método `unapply` que descompone valores para pattern matching, separando estructura de representación | Emir et al. |
| `<<actor>>` | clase | Componente con cola de mensajes, mensajería asíncrona y estado encapsulado; unifica concurrencia thread-based y event-based | Haller & Odersky |

## Marcadores para el diagrama de secuencia

**Base:**
- `<<lambda>>` — sobre la flecha del mensaje: el argumento pasado es una **función ejecutable**.
  Ej.: `coleccion.ordenar(<<lambda>> comparador)`.
- `<<Lazy>>` — nota adyacente al mensaje: la función pasada se ejecuta **después**, no al
  llamar. Ej.: `registro.definir(<<Lazy>> crearRecurso)` (evaluado en el primer acceso).

**Adicionales (del corpus):**
- `<<react>>` — sobre flechas que propagan eventos en grafos de *signals*: la flecha no es una
  llamada explícita sino la **propagación automática** del cambio por el grafo (Salvaneschi 2017).
- `<<send>>` / `<<receive>>` — mensajes **asíncronos entre actores** (Haller & Odersky). Ej.:
  `productor <<send>> procesar(tarea)` con su `<<receive>>` en el ciclo del actor consumidor.
- `<<continuation>>` — sobre flechas que **capturan el control** para reanudación posterior; el
  mensaje suspende el flujo mientras espera el siguiente evento y lo reanuda al recibirlo
  (Chin & Millstein 2008).

---

## Detectores de paradigma (para la Fase 1)

Para reportar el **balance de paradigma**, el agente cuenta proxies OO y FP en el código.

### Señales OO
- Clases con estado mutable y métodos que lo modifican.
- Herencia, polimorfismo de subtipo (dispatch dinámico por receptor).
- Interfaces / clases abstractas.
- Patrones GoF clásicos (Visitor, Strategy, Observer, Decorator, Command, Iterator).
- Encapsulación: getters/setters, modificadores de acceso.
- Identidad estable de objeto (entornos, sesiones, conexiones).

### Señales FP
- Funciones puras sin efectos colaterales.
- Funciones de orden superior (HOF): `map`, `filter`, `reduce`, `flatMap`, callbacks, lambdas.
- Inmutabilidad: `const`, `final`, `val`, copias en vez de mutación.
- Pattern matching / `match` / *destructuring*.
- Tipos algebraicos / *sealed traits* / uniones discriminadas.
- Composición de funciones, currificación, aplicación parcial.
- Mónadas explícitas (`Option`, `Result`, `Either`, `Maybe`, `IO`).

### Balance de paradigma

```
Balance = |señales_OO - señales_FP| / (señales_OO + señales_FP)
```

- `Balance ≈ 0`: código balanceado (multiparadigma efectivo).
- `Balance > 0.7`: código monoparadigma; candidato a refactorización **si** las señales del
  *otro* paradigma servirían al dominio.

> El balance no es bueno ni malo en sí mismo. Coplien (2000): el paradigma lo elige el dominio.
> Los criterios de asignación están en `01-criterios-decision.md`.
