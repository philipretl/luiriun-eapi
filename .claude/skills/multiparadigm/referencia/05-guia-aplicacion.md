# 05 — Guía metodológica de aplicación (§4.6)

> La técnica interviene en el **diseño detallado** en dos modos que comparten criterios,
> notación y catálogo; solo cambia el punto de entrada:
>
> - **Componentes nuevos:** los criterios y la notación guían la asignación de responsabilidades
>   desde los requisitos (pasos 1, 3 y 4).
> - **Sistemas ya construidos (rediseño):** se detectan los patrones presentes, se reformulan
>   con el catálogo y el cambio se aplica por **refactorización** (pasos 2, 5 y 6). La
>   refactorización aquí es revisión del diseño sobre código existente preservando el
>   comportamiento observable.

El agente `/multiparadigm` opera principalmente en **modo rediseño**. La guía de seis pasos se
mapea directamente sobre las seis fases del agente (`agent.md` §3).

---

## Los seis pasos

1. **Descomposición y clasificación.** Descomponer los requisitos/código en componentes
   candidatos y aplicar la **Tabla 4.1** a cada uno.
   *Salida:* lista de componentes clasificados como entidad mutable (OO) o valor/función (FP).
   → *Fase 1 del agente.*

2. **Detección de patrones existentes.** Inventariar los patrones presentes (Strategy, Visitor,
   Observer…) usando el **catálogo** (`03-catalogo-patrones.md`) como lista de verificación. Cada
   patrón clásico detectado es candidato directo de reformulación, con su mecanismo M1–M5
   asociado.
   → *Fase 2 del agente.*

3. **Definición de interfaces híbridas.** Diseñar las interfaces de las clases principales (OO) y,
   en los **puntos de variación** que requieren flexibilidad, sustituir interfaces de un solo
   método por **parámetros de tipo función**. Aplica Open/Closed por composición funcional
   (Narbel 2007).
   → *Fases 3–4 del agente.*

4. **Modelado visual.** Construir los diagramas de clases y secuencia con la notación de
   `02-perfil-uml.md`, marcando explícitamente los métodos `<<pure>>` y los `<<ValueObject>>`
   para que las decisiones queden visibles.
   → *Fase 1 del agente*: produce el/los **diagrama(s) de línea base** en Mermaid («estado antes»),
   en **UML estándar neutro y sin el perfil de la técnica**, como ítem de resultado del análisis
   (uno por subdominio). → *Fase 5 del agente*: aplica el perfil (estereotipos) sobre el código
   «después». El contraste entre la foto neutral y el diseño anotado exhibe la variación que la
   Fase 6 cuantifica.

5. **Refactorización hacia inmutabilidad.** Revisar el diseño preliminar para reducir el estado
   mutable compartido. Si una clase OO tiene mayoría de métodos `<<pure>>`, evaluar convertirla en
   módulo funcional o `<<ValueObject>>`; si una secuencia procedural se puede sustituir por
   composición de funciones, hacerlo.
   → *Fase 5 del agente.*

6. **Validación contra el modelo de evaluación.** Antes de descender a código, contrastar el
   diseño resultante con el modelo de `04-modelo-evaluacion.md`: declarar los **pasos de evolución
   anticipados** y verificar que las decisiones los **absorben** (los cambios anticipados se
   resuelven con costo acotado bajo las métricas del modelo).
   → *Fase 6 del agente.*

> Los pasos pueden **iterarse** a lo largo del diseño. La trazabilidad *criterio → decisión* se
> mantiene en todos ellos.
