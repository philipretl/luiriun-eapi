# 03 — Catálogo de patrones reformulados (§4.4)

> Dieciséis patrones que actualizan referencias clásicas (GoF) y patrones funcionales recientes
> para usarse de forma **híbrida**. Cada patrón se conecta con un criterio de `01-criterios-decision.md`
> y con un mecanismo **M1–M5**. En la Fase 2 el agente los usa como **lista de verificación**
> para detectar patrones existentes; en la Fase 5, como repertorio de reformulación.

Para cada patrón, el catálogo describe: intención, contexto, fuerzas, estructura (notación del
perfil UML), ejemplo de uso, criterios de aplicabilidad y consecuencias (atributos de calidad
cubiertos).

---

## Catálogo (i) — Patrones GoF/OO reformulados con mecanismos funcionales

| # | Patrón | Reformulación híbrida | Mec. |
|---|---|---|---|
| 1 | **Strategy** | Lambda como estrategia inyectable; reemplaza la jerarquía Strategy/ConcreteStrategy por un parámetro funcional | M4 |
| 2 | **Visitor** | Pattern matching + función externa; alternativa: álgebra de objetos (resuelve datos × operaciones a la vez) | M3 / M1 |
| 3 | **Iterator** | Stream + `map`/`filter`/`reduce`; traversal *datatype-generic* | M4 |
| 4 | **Decorator** | Composición de funciones / *wrapping* con HOF (cuando los decoradores son puros y sin estado entre llamadas) | M4 |
| 5 | **Observer** | *Reactive streams* / *signals* declarativos; mejor comprensibilidad y menor acoplamiento (evidencia empírica) | M5 |
| 6 | **Extensible State Machine** | State machine extensible con tipos genéricos y *delimited continuations*; extensión modular de estados y eventos | M5 |

## Catálogo (ii) — Patrones y mecanismos post-GoF (del corpus)

| # | Patrón | Origen | Reformulación | Mec. |
|---|---|---|---|---|
| 7 | **Datatype-Generic** | FP | OO datatype-generic con typeclasses / generic interfaces; resuelve el Expression Problem bidimensionalmente | M2 |
| 8 | **Almost Compositional** | FP | Patrón funcional en OO con mónadas / aplicativos; ahorra código repetitivo en transformaciones tipadas | M4 |
| 9 | **Component Prototyping** | Híbrido | Type-level approach con type classes y functional dependencies; prototipado rápido con seguridad de tipos | M2 |
| 10 | **Actor Unification** | Concurrente | Actores que unifican hilos y eventos vía continuaciones | M5 |
| 11 | **Object Algebra** | Post-GoF | Generalización de Factory + Visitor sin métodos `accept`; resuelve el Expression Problem, extensión bidimensional | M1 |
| 12 | **Immutable Factory Method** | Post-GoF | Genéricos + default methods + factory tipo-específico para reusar métodos sobre tipos inmutables | M2 |
| 13 | **Type Class / Generalized Interface** | Post-GoF | Polimorfismo sin herencia, abierto a tipos nuevos sin tocar definiciones; hace obsoletos Adapter, Factory y partes de Visitor | M2 |
| 14 | **Extractor** (Active Pattern) | Post-GoF | Adaptador entre encapsulación OO y pattern matching FP (`unapply`, active patterns) | M3 |
| 15 | **Parser Combinators** | Post-GoF | Composición FP de parsers con tipos OO en lenguaje multiparadigma | M4 |
| 16 | **Tagless Final / Free Monad** | Post-GoF | Álgebra abstracta polimórfica para interpretación multi-target del mismo AST; separa sintaxis de semántica | M1 |

---

## Notas de aplicabilidad por patrón

- **Strategy** → cuando la variabilidad es de comportamiento puro y la jerarquía OO añade
  indirección sin valor. Consecuencia: extensibilidad y configurabilidad sin nuevas clases.
- **Visitor** → sustituye el double dispatch por extractores/*case classes* (M3) o por álgebras
  de objetos (M1) cuando se necesita extensión de datos **y** operaciones.
- **Iterator** → pipelines de orden superior en vez de iteradores externos; composicionalidad,
  sin estado mutable de iteración, paralelización implícita.
- **Observer** → *signals* reactivos; mejor mantenibilidad y modularidad.
- **Object Algebra** / **Tagless Final** → el mecanismo canónico cuando el cambio anticipado
  abre **ambas** dimensiones (Expression Problem).
- **Type Class / Generalized Interface** → dar comportamiento a tipos de biblioteca sin
  modificarlos ni envolverlos.
- **Extractor** → APIs que exponen pattern matching sobre tipos cuya representación interna debe
  ocultarse.
- **Actor Unification** → unifica concurrencia thread-based y event-based; modularidad y
  rendimiento ajustable.

---

## Reglas de negocio (para la Fase 3)

El agente identifica **reglas de negocio implícitas** y las separa de la mecánica.

**Heurísticas de detección:**
- Constantes mágicas con significado semántico (`MAX_REINTENTOS = 3`, `TASA_IVA = 0.19`).
- Validaciones embebidas en el flujo (`if (edad < 18) rechazar(...)`).
- Cálculos derivados que mezclan fórmula con orquestación.
- Máquinas de estado implícitas (`estado === 'pendiente'`).
- Permisos / roles en línea.

**Tratamiento en el reporte:** para cada regla, (i) ubicación, (ii) enunciado en lenguaje
natural, (iii) grado de mezcla con la mecánica, (iv) paradigma sugerido para encapsularla
(**FP** si es transformación pura; **OO** si porta estado/identidad; **híbrido** si aplica), y
(v) patrón aplicable del catálogo.
