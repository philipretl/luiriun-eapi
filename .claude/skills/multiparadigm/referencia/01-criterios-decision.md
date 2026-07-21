# 01 — Criterios de decisión OO/funcional (§4.2)

> Fuente de verdad para la **asignación de paradigma**. Cada decisión de la Fase 4 del agente
> debe citar uno de estos criterios. No parten de cero: sintetizan la asignación
> dominio→paradigma de Coplien (2000) y Vranić (2009), la clasificación paradigmática de
> patrones de Narbel (2007) y el sistema de mecanismos de abstracción M1–M6.

El principio rector **M6** (asignación de paradigma por subdominio) gobierna la **primera**
decisión; los mecanismos **M1–M5** concretan las decisiones de diseño detallado dentro de cada
subdominio. Los criterios se organizan en cuatro dimensiones: **gestión del estado,
comportamiento, estructura y concurrencia**.

---

## Tabla 4.1 — Tabla de decisión OO/Funcional para diseño detallado

| Característica del problema | Enfoque recomendado | Justificación de flexibilidad |
|---|---|---|
| Entidad con identidad y estado mutable | **OO** (clases con encapsulación) | La encapsulación protege la integridad del estado |
| Flujo de transformación de datos (ETL) | **Funcional** (*pipelines*) | Modularidad por composición de funciones |
| Comportamiento parametrizable simple | **Funcional** (lambdas) | Configurabilidad ligera sin sobrecarga de clases |
| Comportamiento parametrizable complejo | **OO** (interfaces / Strategy) | Polimorfismo con estado e implementaciones intercambiables |
| Nuevos tipos de datos frecuentes | **OO** (jerarquías abiertas de subtipos) | Extensibilidad vía polimorfismo de subtipo |
| Nuevas operaciones frecuentes | **Funcional** (ADT sellado + *pattern matching*, HOF) | Extensibilidad vía nuevas funciones sobre tipos cerrados |
| Nuevos tipos **y** operaciones simultáneos | **Híbrido** (álgebra de objetos / *tagless final*) | Extensibilidad bidimensional: resuelve el *Expression Problem* |
| Alta concurrencia | **Funcional** (inmutabilidad) | Reducción de efectos colaterales y bloqueos |

---

## Dimensión 1 — Gestión del estado y datos

**Criterio 1.1 — Identidad vs. Valor.**
- **OO** cuando el componente es una **entidad del dominio** que requiere identidad única y
  ciclo de vida (nace, cambia, muere) pero conserva su identidad: usuario, sesión, pedido. La
  encapsulación protege el estado mutable interno.
- **Funcional** cuando el componente es un **valor o dato informativo sin identidad propia** que
  debe ser inmutable: coordenadas, montos, DTOs, eventos de dominio. La inmutabilidad evita
  efectos colaterales.

**Criterio 1.2 — Transformación de datos (M4).**
- **OO** cuando la manipulación exige mantener historial de estados internos complejos o
  máquinas de estado.
- **Funcional** cuando se requiere un flujo tipo **pipeline** donde la salida de una operación es
  la entrada de la siguiente sin modificar el dato original (transparencia referencial).

## Dimensión 2 — Comportamiento y extensibilidad

**Criterio 2.1 — Estrategias y algoritmos (puntos de variación; M4).**
- **OO** cuando la estrategia a inyectar es **compleja**, mantiene su propio estado o tiene
  múltiples métodos relacionados (p. ej. un driver de base de datos).
- **Funcional (lambdas)** cuando el comportamiento es una **operación única y puntual**: un
  criterio de filtrado, una fórmula de cálculo de impuestos. Las HOF inyectan comportamiento sin
  la verbosidad de clases anónimas.

**Criterio 2.2 — Extensión de funcionalidad (extensibilidad; M1, M3).**
- **OO** (herencia, polimorfismo) cuando se prevé crecer agregando **nuevos tipos de datos** o
  variantes, pero las operaciones permanecen estables (Open/Closed vía herencia).
- **Funcional** (composición) cuando se prevé crecer agregando **nuevas operaciones** sobre tipos
  existentes. Las HOF componen nuevas abstracciones sin tocar las existentes.

> Esta disyuntiva es la formulación práctica del **Expression Problem**. Cuando el cambio
> anticipado abre **ambas** dimensiones (nuevos tipos *y* nuevas operaciones), el mecanismo
> indicado son las **álgebras de objetos** o las codificaciones **tagless final** (M1).

## Dimensión 3 — Estructura y modularidad

**Criterio 3.1 — Límites arquitectónicos (M6).**
- **OO** para la estructura estática: interfaces de servicios, controladores, inyección de
  dependencias. La OO es superior para definir contratos y módulos independientes.
- **Funcional** para la **implementación interna** de esos módulos (el cuerpo de los métodos),
  especialmente la lógica pura de negocio dentro de las fronteras definidas por las clases.

## Dimensión 4 — Concurrencia y efectos colaterales

**Criterio 4.1 — Procesamiento paralelo (M5).**
- **OO** cuando se requiere sincronización explícita y gestión de recursos compartidos
  (bloqueos, semáforos); aplicable, pero propenso a errores.
- **Funcional** en alta concurrencia donde se explota la **inmutabilidad** y las funciones puras:
  sin estado compartido mutable se eliminan condiciones de carrera y se facilita el paralelismo
  seguro.

---

## Mecanismos de abstracción (M1–M6) — pregunta clave

| Mec. | Pregunta clave | Mecanismo |
|---|---|---|
| **M1** | ¿Cómo crezco tipos y operaciones simultáneamente sin tocar lo existente? | Los datos son funciones que esperan un intérprete (signatura algebraica polimórfica) |
| **M2** | ¿Cómo doy comportamiento nuevo a tipos existentes sin modificarlos ni envolverlos? | Alguien externo aporta la implementación (*type class instance*): polimorfismo ad hoc retroactivo |
| **M3** | ¿Cómo descompongo por casos sin el andamiaje *accept/visit* del Visitor? | ADT sellado + *match* exhaustivo; el compilador verifica que no falta ningún caso |
| **M4** | ¿Cómo represento comportamiento puro sin levantar jerarquías de clases? | Una función como valor: lambda como estrategia, closure como comando, pipeline como iterador |
| **M5** | ¿Cómo propago cambios sin acoplar sujetos a observadores? | Grafo declarativo de dependencias: el *runtime* propaga el cambio, no el programador |
| **M6** | ¿Qué paradigma gobierna este subdominio? | Composición de paradigmas por subdominio (nivel arquitectónico; principio rector) |
