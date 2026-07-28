# Guion podcast + guía del presentador — Aplicación de la técnica multiparadigma

> **Técnica:** Vega‑Mosquera‑Hurtado (Universidad del Cauca, 2026) — hibridación FP/OO con decisión trazable y medición de flexibilidad (modelo de Eden & Mens, 2006).
> **Caso:** `luriun-eapi`, microservicio NestJS/TypeScript de facturación electrónica ante la DIAN (proveedor Factus).
> **Dos corridas:** `2026-07-22` (refactor de la línea base OO) y `2026-07-23` (implementación de la operación *nota crédito*).
>
> **Cómo usar este archivo:**
> - Para **NotebookLM**: súbelo como fuente y genera el audio. Está escrito como diálogo de dos voces (**ANA**, conduce; **LEO**, el ingeniero) para que salga conversacional.
> - Para **ti, presentando en vivo**: cada `##` es un bloque autónomo; al final tienes el **Anexo A — Chuleta del presentador**, un checklist exhaustivo de todos los cambios, para que no se te escape ninguno.
> - Duración leído: ~30–35 min. Marca con ⏱️ los bloques que puedes saltar si vas corto de tiempo.

---

## 0. Gancho (1 min)

**ANA:** Hoy no traemos teoría de pizarra: traemos un microservicio real, en producción, de facturación electrónica ante la DIAN. Le aplicamos una técnica de diseño *multiparadigma* —mezclar orientación a objetos y programación funcional— pero con método: decidiendo módulo por módulo, dejando por escrito *por qué* cada cambio, y midiendo si de verdad mejoró la flexibilidad.

**LEO:** Y lo hicimos en dos tandas separadas por un día. La primera, el 22, refactorizó la base. La segunda, el 23, añadió una operación nueva —la nota crédito— y sirvió para *cobrar* una promesa que habíamos dejado firmada en la primera. Esa es la historia: no "metimos funcional", sino "predijimos un beneficio, lo justificamos, y lo verificamos".

**ANA:** Vamos por partes. Empecemos por qué significa "medir flexibilidad", porque es lo que da rigor a todo lo demás.

---

## 1. La regla del juego: declarar antes, medir después ⏱️

**ANA:** Leo, la palabra "flexibilidad" suena a folleto. ¿Cómo se mide sin hacer trampa?

**LEO:** Usamos el modelo de **Eden y Mens, de 2006**. La idea es simple: el costo de un cambio se mide en *cuántos módulos y cuántas líneas tienes que tocar* para introducirlo, distinguiendo entre lo que **añades** —barato, seguro— y lo que **modificas** —caro, arriesgado, porque puedes romper lo que ya funciona.

**ANA:** ¿Y dónde está la trampa que hay que evitar?

**LEO:** La trampa clásica es **elegir el escenario de cambio *después* de ver tu refactor**, para que luzca bien. La técnica lo prohíbe: te obliga a **declarar los cambios anticipados ANTES de medir**. Nosotros fijamos tres, que llamamos delta uno, dos y tres:

- **δ₁** — añadir un **proveedor** nuevo (por ejemplo Alegra). Esto estresa el eje de *tipos*.
- **δ₂** — añadir una **operación** nueva al contrato (por ejemplo emitir nota crédito). Estresa el eje de *operaciones*.
- **δ₃** — añadir una **variante puntual** (una reacción nueva a un evento, o un mapeo específico). Estresa los *puntos de variación*.

**ANA:** Y esos tres cubren...

**LEO:** Las tres dimensiones que el modelo evalúa: extensibilidad, modularidad y puntos de variación. Sin solaparse. Y lo importante: como los declaramos antes, cualquier mejora que reportemos es honesta, no elegida a conveniencia.

---

## 2. Radiografía del código: el "balance de paradigma" (día 22)

**ANA:** Primera tanda. Antes de tocar nada, ¿qué diagnóstico dieron?

**LEO:** Medimos el **balance de paradigma**: contamos señales de OO frente a señales de FP. Encontramos unas 34 señales OO —interfaces de contrato, catorce y pico clases de dominio con getters y setters, patrones de diseño clásicos, herencia, estado mutable encapsulado— contra apenas 6 señales FP —algunos `readonly`, una unión de tipos para el estado "emitida o fallida".

**ANA:** Y eso da un número.

**LEO:** La fórmula es la diferencia sobre la suma: veintiocho sobre cuarenta, **0.70**. En esta escala, cerca de 1 significa "monoparadigma"; cerca de 0, "bien hibridado". Un 0.70 dice: *esto es orientación a objetos casi pura*.

**ANA:** ¿Eso es un veredicto de "está mal"?

**LEO:** No, y quiero que quede clarísimo porque es el alma de la técnica: **la detección no dice "OO malo"**. Solo señala que hay ciertos rincones donde *algunas* señales funcionales le servirían al dominio. Además, esta rama es la **línea base congelada** del estudio: la dejamos OO a propósito para tener contra qué comparar.

---

## 3. La decisión de fondo: un paradigma por subdominio

**ANA:** Aquí viene lo que para mí es el corazón. No trataron el proyecto como un bloque.

**LEO:** Correcto. Lo partimos en subdominios y a cada uno le aplicamos el **principio rector** —lo llamamos mecanismo M6—: preguntarle a cada zona "¿quién debe gobernar aquí?". Y salió un mapa:

- **Proveedores** (el contexto que elige proveedor, el contrato, el adaptador a Factus) → **OO**. Es un límite arquitectónico, con inyección de dependencias y estado —HTTP, autenticación, caché—. Criterio: los límites y las estrategias complejas con estado son de objetos.
- **La entidad `Invoice`** → **OO**. Tiene identidad y ciclo de vida. Criterio: si hay identidad, es entidad, es objeto.
- **Los valores** que componen la factura —cliente, ítem, impuesto, detalle de pago, el resultado de la emisión— → **FP inmutable**. Son datos sin identidad. Criterio: valor sin identidad, mejor inmutable.
- **La traducción** —convertir la factura al JSON de Factus, y leer la respuesta— → **FP puro**. Es un ETL, dato entra, dato sale, sin efectos.
- **Los observadores y la cola** —notificar "factura emitida", reintentos, callbacks— → **OO**. Es la frontera donde viven los efectos.

**ANA:** Entonces la regla no es ideológica.

**LEO:** Para nada. Es: **funciones donde transformas datos sin efectos; objetos donde hay identidad, estado o frontera con el mundo**. Y la técnica es explícita: aplicada a un diseño OO ya bien hecho, hay que *dejar intactas* las fronteras OO. No forzar funcional donde no toca.

---

## 4. Los seis patrones detectados (y dónde aprietan) ⏱️

**ANA:** Ustedes catalogaron los patrones de diseño que ya vivían en el código. Cuéntalos, porque cada uno esconde una tensión.

**LEO:** Seis, contra el catálogo de la técnica:

1. **Strategy / Context** — el selector de proveedor por clave. OO puro y **correcto**: la estrategia tiene estado. Sin tensión.
2. **Adapter** — `FactusProvider` traduciendo entre nuestro dominio y Factus. OO correcto: encapsula entrada/salida con estado.
3. **Observer** — el subject que notifica a los observadores cuando se procesa una factura. OO clásico. El catálogo sugería *signals* reactivos, pero el fan-out es a uno o dos observadores, sin grafo de dependencias, así que no se justificaba.
4. **Strategy de un solo método** — la interfaz de observador `IInvoiceObserver`, que tiene un único método más un `name`. Un comportamiento puntual envuelto en una clase entera: candidato claro a función.
5. **Template Method** — la jerarquía de correos `InvoiceEmail`, con un `render()`. Renderizado puro atrapado en una jerarquía.
6. **Factory** — el registro de proveedores y observadores por `useFactory`. Punto de extensión correcto.

Y dos formas imperativas: un **iterador ad-hoc** —bucles `for` acumulando arrays en el builder y en la entidad— y una **lectura defensiva** —una cascada de operadores `??` armando el resultado por setters.

**ANA:** Y la tensión gorda, la que gobierna todo, ¿cuál es?

**LEO:** El **Expression Problem** en el contrato de proveedores. Pero eso merece su propio capítulo; lo abro en el bloque 7. Antes, las reglas de negocio.

---

## 5. Ocho reglas de negocio que estaban escondidas ⏱️

**ANA:** Un hallazgo importante fue que había *reglas de negocio* mezcladas con la mecánica. ¿Cuáles?

**LEO:** Detectamos ocho. Las nombro para que se vea el patrón:

- **R1** — los valores por defecto de la DIAN: documento "01", tipo de operación "10", enviar correo verdadero, país "CO", unidad de medida "94", código estándar "999", pago de contado. Estaban **dispersos** como `?? '01'`, `?? '10'` a mitad del armado. Es política pura → se extrae a una función `applyDianDefaults`.
- **R2** — qué rango de numeración usar: el activo cuyo documento sea "factura de venta". Estaba **incrustado** en un bucle sobre la respuesta HTTP con caché. La regla (qué rango) se separa de la mecánica (el fetch).
- **R3** — no se puede cancelar una factura ya validada por la DIAN. Es ciclo de vida de la entidad → **se queda en OO**, no se toca.
- **R4** — el borrado es idempotente: un 404 del proveedor igual cancela localmente. Híbrido: la decisión "404 es éxito" es pura; el efecto es OO.
- **R5** — idempotencia por clave: si ya existe, no re-encolar. Ya está bien ubicada, en su frontera.
- **R6** — política de reintentos: cinco intentos, backoff exponencial. Constantes mágicas repartidas → conviene nombrarlas.
- **R7** — formateo de montos a dos decimales. Ya son funciones puras; solo centralizarlas.
- **R8** — si el destinatario no tiene correo, se omite el envío. Guarda puntual, correcta donde está.

**ANA:** O sea, no todas se mueven.

**LEO:** Exacto, y eso es clave: **las reglas de identidad y ciclo de vida se quedan en OO** (R3, R5); las **reglas puras** que estaban mezcladas (R1, R2, R7) se sacan a funciones para hacerlas visibles y testeables. Cada decisión con su criterio.

---

## 6. Las seis propuestas del día 22, una por una

**ANA:** Vamos al grano de los cambios. Seis propuestas, que llamaron P1 a P6. Cuéntalas todas, que esto es lo que la gente quiere ver.

**LEO:** Van agrupadas. Las **cuatro primeras son autónomas y de bajo riesgo** —el comportamiento observable no cambia, lo verifica la suite de tests—; las **dos últimas son guiadas**, o sea, requerían una decisión del desarrollador.

**P1 — el builder de la petición pasa de clase a funciones puras.** Antes, `FactusRequestBuilder` era una clase que se instanciaba por cada factura, guardaba `this.invoice` y usaba bucles `for` para acumular ítems, clientes, pagos. Después: funciones puras exportadas. `buildItems` es un `map`. El dato entra como argumento, no como campo del objeto. Sin estado por instancia. Estereotipos: módulo puro.

**P2 — el resultado de emisión pasa a objeto de valor inmutable.** `IssueResult` tenía siete setters y siete getters mutando campos privados. Después: campos `readonly`, se construye una sola vez, y `Object.freeze` para blindarlo. Y aquí un detalle de compatibilidad importante: los consumidores ya lo leían por propiedad de solo lectura, así que el cambio es **transparente** para ellos; solo cambia cómo se *construye*.

**P3 — el lector de la respuesta pasa de clase a función pura.** `FactusResponseReader` era otra clase con estado. Después: una función `readFactusResponse` que toma la respuesta y arma el resultado inmutable de P2 de un solo golpe, con lectura defensiva.

**P4 — la regla R1 se convierte en política pura.** Los defaults de la DIAN, que estaban dispersos, se agrupan en `applyDianDefaults`: una función que recibe el payload parcial y la factura, y rellena los valores por defecto. La regla de negocio queda a la vista, aislada del armado.

**ANA:** Y con eso, `FactusProvider` casi no cambia.

**LEO:** Dos líneas. Donde decía "nuevo builder, punto build" ahora dice "buildFactusRequest de la factura". Donde decía "nuevo reader" ahora dice "readFactusResponse de la respuesta". Nada más.

**ANA:** Vamos a las guiadas.

**LEO:** **P5 — el observador pasa a función de orden superior.** La interfaz de un solo método se reemplaza por una **reacción con nombre**: un objeto con `name` y una función `react` que recibe el evento. Aquí hubo **decisión del desarrollador**: le preguntamos si valía la pena conservar el `name`, y dijo que sí —lo usa el endpoint de salud y el diagnóstico—. Así que adoptamos `NamedReaction`, que conserva el nombre pero elimina todo el andamiaje de clase por observador. El subject itera la lista con la misma notificación aislada, con try-catch por reacción.

**P6 — el contrato de proveedores se reformula como un álgebra de capacidades.** Esta es la grande, y la abro en el próximo bloque porque es el corazón conceptual de todo el trabajo.

---

## 7. El Expression Problem y P6, a fondo

**ANA:** Necesito que expliques el Expression Problem como si yo no supiera de esto, porque es la bisagra.

**LEO:** Imagina una rejilla. En las **filas**, los *tipos*: Factus, Alegra, el próximo proveedor. En las **columnas**, las *operaciones*: emitir factura, anular, emitir nota crédito. Cada celda es "cómo hace este proveedor esta operación".

El Expression Problem dice: según cómo organices el código, crecer en una dirección te sale gratis y en la otra te sale caro.

- La **orientación a objetos** te deja **añadir una fila** —un proveedor nuevo— sin tocar nada: creas una clase que cumple el contrato y la registras. Coste constante, O(1). Pero **añadir una columna** —una operación nueva— te obliga a entrar a la interfaz *y a cada proveedor existente* a implementarla. Coste proporcional al número de proveedores, O(N).
- La **programación funcional** clásica es al revés: añadir operación es fácil, añadir tipo te obliga a tocar todo.

**ANA:** ¿Y no se pueden tener las dos cosas?

**LEO:** Sí, con un patrón híbrido: **álgebra de objetos**, también llamado *tagless final*, que es nuestro mecanismo M1. La idea: en vez de que "proveedor" sea un contrato gordo con un método por operación, lo defines como un **vocabulario de capacidades primitivas** —"sé hacer un POST autenticado", "sé un GET", "sé traducir esta factura a mi formato", "sé leer esta respuesta"—. Y las **operaciones** se vuelven **funciones sueltas** que *combinan* ese vocabulario.

**ANA:** Entonces emitir factura es...

**LEO:** ...una función `issueInvoice` que dice: "toma las capacidades del proveedor, traduce la factura, haz el POST a la ruta de facturas, lee la respuesta". Y añadir "emitir nota crédito" es **escribir una función `issueCreditNote` al lado**, sin abrir Factus ni ningún proveedor. Añades una columna sin tocar ninguna fila. Eso colapsa el coste de O(N) a O(1) **en la orquestación**.

**ANA:** Pero —y aquí viene lo honesto— eso no se decidió porque sonara elegante.

**LEO:** No. El patrón álgebra tiene un costo real: es más indirecto, más difícil de leer para quien no lo conoce. **Solo se justifica si de verdad vas a añadir operaciones.** Si tu contrato va a tener un método para siempre, forzarlo es sobreingeniería. Por eso se lo **preguntamos al desarrollador**. Confirmó: "sí, van a llegar más operaciones —notas crédito, notas débito—". Con esa confirmación, y solo con ella, adoptamos P6 y dejamos escrito en el informe del 22: *"esto va a producir un salto de O(N) a O(1) cuando lleguen las operaciones"*. Una hipótesis fechada.

---

## 8. Lo que deliberadamente NO se tocó

**ANA:** Y hay una sección que me encantó del informe: las cosas que decidieron **no** cambiar. Porque es tan importante como lo que sí.

**LEO:** Totalmente. Refactorizar de más es un riesgo. Dejamos explícito, con criterio:

- **El contexto de proveedores / Strategy** se mantiene OO. La estrategia inyectada es compleja y con estado —HTTP, auth, caché—. No se reemplaza por lambdas.
- **La entidad `Invoice`** se mantiene OO. Tiene identidad y ciclo de vida. Solo ofrecimos, opcional, un método inmutable como alternativa al setter, sin quitarle su naturaleza de entidad.
- **El Observer como grafo reactivo con signals** — **no procede**. El catálogo lo sugería, pero el fan-out es a uno o dos observadores sin grafo de dependencias; meter *reactive streams* sería maquinaria sin necesidad. Sería un delta negativo. Solo aligeramos a función (P5).
- **Reintentos y cola de BullMQ** — es infraestructura, fuera del alcance de la técnica.

**ANA:** O sea, cada "no" también lleva su criterio.

**LEO:** Esa es la contribución metodológica principal: **trazabilidad de criterio a decisión**. Cada cambio y cada no-cambio cita exactamente el criterio que lo justifica. Una propuesta sin criterio citado se rechaza por protocolo, no por opinión.

---

## 9. El delta del día 22: honesto, con su matiz

**ANA:** Antes de saltar al día 23, ¿cuál fue el veredicto de flexibilidad de esta primera tanda?

**LEO:** Separado por dimensión, y con cuidado de no vender humo:

- **Extensibilidad por tipos (δ₁, proveedor nuevo):** ya era óptima en OO, O(1). El multiparadigma **no cambia la clase asintótica**; solo reduce líneas y complejidad *dentro* del nuevo adaptador, porque su traducción se escribe como pipeline puro. Mejora **acotada**.
- **Extensibilidad por operaciones (δ₂):** aquí está el salto **asintótico**, de O(N) a O(1) en el código existente que hay que *modificar*, gracias a P6. Pero **solo se declara porque el dev confirmó que las operaciones proliferarían**.
- **Puntos de variación y modularidad (δ₃ y la traducción):** ganancia **de constante** —no asintótica—: pipelines puros, valores inmutables, observadores como funciones. Menos líneas, menos complejidad por módulo, reglas visibles.

**ANA:** Y el matiz honesto que repiten mucho.

**LEO:** Que el salto O(N) a O(1) aplica a la **orquestación**. Si una operación exige un *mapeo de payload genuinamente distinto por proveedor*, ese mapeo sigue siendo O(N) en líneas **añadidas** —pero aditivas, nunca modificaciones de lo existente—. Lo dejamos escrito con esas palabras. Un informe que solo trae buenas noticias no es de fiar.

---

## 10. Día 23: la nota crédito como prueba de fuego

**ANA:** Segunda tanda, un día después. Llega la operación nueva de verdad.

**LEO:** Sí, y cambia el **modo de trabajo**: ya no es refactorizar código monoparadigma, es **añadir componentes nuevos** sobre una base que *ya* es multiparadigma —la del 22, aplicada en este branch—. De hecho, el balance de paradigma esta vez dio **0.15**: confirmación de que la base quedó bien hibridada. Cuanto más bajo, más mezclado.

**ANA:** Y el patrón dominante ahora...

**LEO:** ...es justo el tagless final que introdujimos. Esta corrida es literalmente la comprobación de la promesa: la operación nueva se añade **componiendo el vocabulario primitivo existente**.

---

## 11. Todos los cambios de la nota crédito (el recorrido completo)

**ANA:** Aquí quiero el inventario completo, capa por capa, porque son muchos archivos y quiero que la gente vea la anatomía.

**LEO:** Perfecto. Lo agrupo en seis capas. Todo es **aditivo**: no se modifica la lógica de la factura.

**Capa 1 — el álgebra de proveedores.** Añadimos al contrato tres primitivas nuevas: la **ruta** de la nota crédito, un `toCreditNoteRequest` que traduce, y un `fromCreditNoteResponse` que lee. Y añadimos la **operación** `issueCreditNote`: una función de nueve líneas que pide el payload, hace el POST y lee la respuesta. `issueInvoice` queda **intacto**. Esto es la materialización del O(1).

**Capa 2 — el dominio.** Dos piezas nuevas: la entidad **`CreditNote`** —con identidad, su `referenceCode`, su ciclo de vida— que **reutiliza** los objetos de valor de la factura (cliente, ítem, impuesto, pago) y añade lo suyo: `correctionConceptCode` obligatorio, `customizationId` y `billNumber` opcionales, y un `customer` opcional. Y el objeto de valor **`CreditNoteResult`**, inmutable, con `Object.freeze`; ojo al detalle de dominio: la nota crédito produce **CUDE**, no CUFE como la factura.

**Capa 3 — la traducción Factus.** Aquí hubo una **extracción** además de lo nuevo. Sacamos las secciones comunes —`fmt`, `buildCustomer`, `buildItems`, `buildPaymentDetails`— que estaban privadas dentro del builder de factura, a un módulo compartido `factus-sections`. El builder de factura ahora las **importa** (misma salida, menos líneas). Y añadimos el **builder** y el **reader** de la nota crédito, que reutilizan esas secciones. El builder añade su propia política de defaults: `applyCreditNoteDefaults`, con el `customization_id` por defecto "20".

**ANA:** Y en el proveedor concreto.

**LEO:** `FactusProvider` gana los tres métodos del álgebra más un `resolveCreditNoteRangeId`: porque la nota crédito usa un **rango de numeración propio**, distinto al de factura de venta. Eso requiere I/O y caché con TTL, así que vive en el proveedor —frontera OO—, no en la función pura. Reutiliza el fetch de rangos existente, filtra por documento que contenga "nota" y "crédito", y admite un override por variable de entorno.

**Capa 4 — el pipeline asíncrono `credit-notes/`.** Un módulo nuevo, **paralelo a `invoices/`**: DTOs con validación, repositorio (interfaz + Prisma), mapper, servicio, controlador, cola y processor. El controlador expone `POST /credit-notes` que responde 202, más los GET de consulta. El servicio hace el enqueue idempotente y persiste en estado pendiente. El processor emite, persiste emitida o fallida, y **reutiliza** el subject de observadores y el servicio de callbacks sin tocarlos.

**Capa 5 — persistencia.** Dos modelos nuevos en Prisma, `CreditNote` y `CreditNoteEvent`, reutilizando los enums de estado que ya existían. Con sus índices por tenant, por proveedor y por referencia.

**Capa 6 — el cableado.** Un token de inyección nuevo para el repositorio, el registro del módulo en la app, y las claves de traducción i18n en español e inglés para los mensajes de la nota crédito.

**ANA:** Cuando lo enumeras así se ve el tamaño: es una feature entera.

**LEO:** Once archivos nuevos y tres de cableado, más o menos. Pero fíjate en la proporción: **casi todo es "añadido", casi nada es "modificado"**. Y lo que se modificó de existente —extraer las secciones— fue mover código, no cambiar su comportamiento.

---

## 12. Las reglas de la nota crédito ⏱️

**ANA:** ¿Y qué reglas de negocio nuevas trajo?

**LEO:** Siete, contando una compartida. Las puras se aíslan en funciones; las que tienen estado o entrada/salida viven en la frontera OO:

- **R2.1** — una nota crédito corrige una factura: lleva un código de concepto de corrección **obligatorio**. Se valida en el borde (DTO) y se transporta en la entidad. OO.
- **R2.2** — el `customization_id` por defecto es "20". Valor puro → va en `applyCreditNoteDefaults`.
- **R2.3** — si no mandas datos de cliente, Factus toma los de la factura referenciada. Se modela como cliente opcional; el builder decide omitir la sección. FP/OO.
- **R2.4** — usa un rango de numeración **propio**, distinto al de factura. Requiere caché y estado → OO, en el proveedor.
- **R1** — el medio de pago por defecto es contado. **Reutilizada** de la factura: la misma función pura sirve a las dos.
- **R2.5** — idempotencia por clave. Frontera OO, en el servicio.
- **R2.6** — reintentos con backoff; en el último intento marca fallida. Máquina de estados del job, OO.

**ANA:** Otra vez la misma disciplina: puras a funciones, estado a objetos.

**LEO:** Y ninguna regla quedó mezclada con el mapeo dato a dato. Ese fue el criterio.

---

## 13. El veredicto: la promesa cobrada, con su límite

**ANA:** Momento de la verdad. ¿Se cumplió lo que prometieron el día 22?

**LEO:** Se cumplió **exactamente donde dijimos, y solo donde dijimos**. Comparamos dos versiones: la línea base monoparadigma —un contrato monolítico con un método por operación— contra el diseño multiparadigma vigente. Y medimos qué cuesta meter la nota crédito en cada una.

- En la **orquestación**: en la versión vieja, habrías tenido que añadir un método `issueCreditNote` en **cada** proveedor: uno más N. En la nueva: **una sola función**, proveedores intactos. Eso es el **O(N) a O(1)**, hecho realidad.
- En la **traducción**: sigue siendo O(N). El mapeo del formato de la nota crédito de Factus hay que escribirlo; si mañana entra Alegra, habrá que escribir el suyo. Es **conocimiento de dominio irreducible**: ningún patrón te ahorra saber la forma del payload. Pero es aditivo —una función nueva— y **nunca te obliga a modificar** una operación existente.
- En los **tipos** (la entidad y el VO nuevos): O(1) en ambas versiones; la técnica solo aporta **reuso** de los objetos de valor, menos líneas nuevas.

**ANA:** Así que la mejora asintótica es real pero parcial.

**LEO:** Real, parcial y localizada en la orquestación. Y esa honestidad es el punto: la técnica no promete magia, promete un delta medible con su matiz explícito. La contribución grande no es "funcional mola", es que **el resultado dependía de lo que declaramos que iba a cambiar**: δ₂ solo mejora porque de antemano se dijo que las operaciones crecerían. Si hubieran sido estables, forzar el álgebra habría sido un error, y el informe lo habría marcado como tal.

---

## 14. Verificación y lo que queda pendiente

**ANA:** Antes de cerrar: ¿esto compila y pasa pruebas, o es diseño de pizarra?

**LEO:** Aplicado y verificado. En el working tree, con `build`, `lint` y `test` en verde: **21 de 21 pruebas**. Se corrió también la generación del cliente de Prisma. Lo único que el agente **no** ejecuta —a propósito— es la **migración de base de datos**: eso lo corre el desarrollador contra su base, porque tocar el esquema de datos de producción no es algo que se automatice a ciegas.

**ANA:** Y todo esto está sin commitear todavía.

**LEO:** Como diff revisable, estilo pull request. La técnica es de auditoría universal: nada se aplica sin aprobación, y nada se da por bueno sin verificación.

---

## 15. Moraleja para el equipo (cierre)

**ANA:** Cerremos con lo que un desarrollador se debería llevar de todo esto.

**LEO:** Cuatro ideas.

**Primera: el paradigma es una decisión local, no global.** En un mismo servicio, la traducción quiere ser funcional y la cola quiere ser objetos. Elige por módulo, según si el trabajo es transformar datos o gestionar identidad y efectos.

**Segunda: no refactorices por estética, refactoriza contra un futuro declarado.** Antes de meter un patrón sofisticado, pregunta "¿qué eje va a crecer, tipos u operaciones?". Si no lo sabes, pregúntaselo a quien mantiene el código. La respuesta cambia cuál es el diseño correcto.

**Tercera: escribe por qué cambias y por qué NO cambias.** El valor no está solo en el código nuevo, sino en la traza: cada decisión citando su criterio. Eso es lo que un equipo puede auditar y confiar.

**Cuarta: sé honesto con el delta.** Separa la mejora asintótica —la que cambia cómo escala tu costo— de la mejora de constante —código más limpio— y admite lo que *no* mejora.

**ANA:** Y la prueba de que el método sirve...

**LEO:** ...fue que la promesa que escribimos el 22 se pudo cobrar el 23, con la nota crédito, exactamente donde dijimos y solo donde dijimos. Para un equipo, eso vale más que cualquier diagrama bonito.

**ANA:** Gracias, Leo.

**LEO:** A ustedes.

---
---

# Anexo A — Chuleta del presentador (checklist exhaustivo)

> Úsalo como notas de orador. Cada punto es algo que puedes decir o señalar en pantalla. No tienes que decir todo; es tu red de seguridad para no olvidar nada.

### A.1 — Encuadre (30 s)
- [ ] Técnica Vega‑Mosquera‑Hurtado, U. del Cauca, 2026: hibridar FP/OO **con método**.
- [ ] Caso real: `luriun-eapi`, facturación electrónica DIAN, NestJS/TS, proveedor Factus.
- [ ] Dos corridas: 22/jul = refactor de baseline; 23/jul = nueva operación (nota crédito) = comprobación.
- [ ] Regla de oro: **declarar los cambios anticipados ANTES de medir** (evita autoengaño).

### A.2 — Corrida 22/jul: diagnóstico
- [ ] Balance de paradigma = **0.70** (≈34 señales OO vs 6 FP) → monoparadigma OO **deliberado** (línea base congelada).
- [ ] La detección **NO** dice "OO malo"; señala rincones donde FP ayudaría.
- [ ] Mapa de paradigma por subdominio (mecanismo M6):
  - Proveedores/contexto/adapter → **OO** (frontera, estado).
  - `Invoice` (entidad) → **OO** (identidad).
  - Valores (customer, item, tax, payment, result) → **FP inmutable**.
  - Traducción (builder/reader) → **FP puro** (ETL).
  - Observers + cola → **OO** (efectos).

### A.3 — Corrida 22/jul: patrones (6) y reglas (8)
- [ ] Patrones: Strategy/Context, Adapter, Observer, Strategy-de-1-método, Template Method, Factory (+ iterador imperativo y lectura defensiva).
- [ ] Tensión principal: **Expression Problem** en el contrato de proveedores.
- [ ] Reglas: R1 defaults DIAN, R2 rango de numeración, R3 no cancelar validada, R4 delete idempotente, R5 idempotencia, R6 reintentos, R7 formato montos, R8 sin email no envía.
- [ ] Puras y mezcladas (R1, R2, R7) → salen a funciones. Identidad/ciclo de vida (R3, R5) → se quedan OO.

### A.4 — Corrida 22/jul: las 6 propuestas
- [ ] **P1** builder → funciones puras (map, sin `this`). *Autónoma.*
- [ ] **P2** `IssueResult` → objeto de valor inmutable (`readonly` + `Object.freeze`); **transparente** para consumidores. *Autónoma.*
- [ ] **P3** reader → función pura `readFactusResponse`. *Autónoma.*
- [ ] **P4** R1 → `applyDianDefaults` (política pura). *Autónoma.*
- [ ] `FactusProvider.issueInvoice` cambia **solo 2 líneas**.
- [ ] **P5** `IInvoiceObserver` → `NamedReaction` (HOF con `name`). *Guiada:* dev decidió **conservar `name`** (lo usa `/health`).
- [ ] **P6** contrato de proveedores → **álgebra de capacidades (tagless final, M1)**. *Guiada:* dev confirmó que **las operaciones proliferarán**.

### A.5 — Expression Problem (el concepto clave)
- [ ] Rejilla: filas = tipos (proveedores), columnas = operaciones (factura, nota crédito…).
- [ ] **OO**: añadir fila = O(1); añadir columna = **O(N)** (tocas cada proveedor).
- [ ] **FP** clásica: al revés.
- [ ] **Tagless final (M1)**: proveedor = vocabulario de primitivas; operación = función que las combina → añadir columna = **O(1)** en orquestación.
- [ ] Se adoptó **solo porque** se declaró que las operaciones crecerían (si no, sería sobreingeniería).

### A.6 — Lo que NO se tocó (y por qué)
- [ ] Context/Strategy → OO (estrategia con estado).
- [ ] `Invoice` → OO (identidad).
- [ ] Observer reactivo/signals → **descartado** (fan-out a 1–2, sin grafo; sería maquinaria inútil).
- [ ] Reintentos/BullMQ → infraestructura, fuera de alcance.
- [ ] Mensaje: **cada "no" cita su criterio** = trazabilidad criterio→decisión.

### A.7 — Corrida 23/jul: contexto
- [ ] Modo: **componentes nuevos** sobre base ya multiparadigma.
- [ ] Balance = **0.15** → hibridación efectiva confirmada.
- [ ] Es la **comprobación** de la promesa de P6.

### A.8 — Corrida 23/jul: TODOS los cambios (aditivos)
- [ ] **Álgebra:** +ruta, +`toCreditNoteRequest`, +`fromCreditNoteResponse`, +operación `issueCreditNote`. `issueInvoice` **intacto**.
- [ ] **Dominio:** +entidad `CreditNote` (reúsa VOs; +`correctionConceptCode` obligatorio, `customizationId?`, `billNumber?`, `customer?`), +VO `CreditNoteResult` inmutable (**CUDE**, no CUFE).
- [ ] **Traducción:** **extracción** de `factus-sections` (compartidas); builder de factura las importa; +builder y +reader de nota crédito; +`applyCreditNoteDefaults` (`customization_id`="20").
- [ ] **Provider Factus:** +3 métodos del álgebra, +`resolveCreditNoteRangeId` (rango propio, caché TTL, override por env).
- [ ] **Pipeline `credit-notes/`** (paralelo a `invoices/`): DTOs, repo interfaz+Prisma, mapper, service (enqueue idempotente), controller (`POST /credit-notes` 202 + GETs), cola, processor. **Reúsa** Observer + Callback.
- [ ] **Persistencia:** +modelos Prisma `CreditNote` y `CreditNoteEvent` (reúsa enums).
- [ ] **Cableado:** +token de repo, +módulo en la app, +claves i18n es/en.
- [ ] Proporción: ~11 nuevos + 3 wiring; **casi todo añadido, casi nada modificado**.

### A.9 — Reglas de la nota crédito (7)
- [ ] R2.1 concepto de corrección obligatorio (OO, DTO+entidad).
- [ ] R2.2 `customization_id`="20" (FP pura).
- [ ] R2.3 sin cliente → toma el de la factura (cliente opcional).
- [ ] R2.4 rango de numeración propio (OO, caché).
- [ ] R1 pago contado por defecto (**reutilizada** de factura).
- [ ] R2.5 idempotencia (OO, service).
- [ ] R2.6 reintentos/backoff (OO, processor).

### A.10 — Veredicto de flexibilidad
- [ ] **Orquestación:** O(N) → **O(1)** (issueCreditNote una vez; proveedores intactos). ✅ promesa cumplida.
- [ ] **Traducción:** sigue **O(N)** — dominio irreducible, pero **aditivo** (nunca modifica lo existente).
- [ ] **Tipos** (entidad+VO): O(1) en ambas; la técnica aporta **reuso** de VOs.
- [ ] Mensaje honesto: mejora asintótica **real pero parcial**; ninguna dimensión se degrada.

### A.11 — Estado y cierre
- [ ] Verificado: build + lint + **test 21/21** en verde; `prisma generate` corrido.
- [ ] **Pendiente del dev:** la migración de BD (el agente no la ejecuta contra la base).
- [ ] Sin commit: diff revisable estilo PR; auditoría universal.
- [ ] Moraleja: (1) paradigma local, no global; (2) refactor contra futuro declarado; (3) documenta el porqué y el por-qué-no; (4) delta honesto (asintótico vs constante).

---

# Anexo B — Glosario exprés

- **Balance de paradigma:** 0–1; ~1 monoparadigma, ~0 hibridado. Baseline 0.70 → nota crédito 0.15.
- **Expression Problem:** tensión tipos (proveedores) vs operaciones (facturas, notas crédito).
- **Tagless final / álgebra de capacidades:** proveedor = vocabulario de primitivas; operaciones = funciones que lo combinan.
- **Objeto de valor inmutable:** dato `readonly`, construido una vez, `Object.freeze` (`IssueResult`, `CreditNoteResult`).
- **HOF (función de orden superior):** función que se pasa como valor (los observadores `NamedReaction`).
- **Eden & Mens (2006):** modelo de costo de evolución; cuenta módulos/líneas **añadidas** vs **modificadas**.
- **O(N) → O(1):** antes tocabas N proveedores para una operación nueva; ahora escribes 1 función (aplica a **orquestación**).
- **CUFE / CUDE:** código único de la factura / de la nota crédito (documento electrónico DIAN).
- **δ₁, δ₂, δ₃:** cambios anticipados declarados antes de medir (proveedor / operación / variante de mapeo).

# Anexo C — Criterios y mecanismos citados

**Criterios de decisión (Tabla 4.1):**
- **1.1** identidad → OO (entidad); valor sin identidad → FP inmutable.
- **1.2** transformación tipo pipeline → FP.
- **2.1** comportamiento puntual simple → lambda/FP; comportamiento complejo con estado → OO.
- **2.2** crecen tipos → OO; crecen operaciones → FP; crecen **ambos** → híbrido (tagless final).
- **3.1** límites arquitectónicos / contratos → OO.

**Mecanismos (M1–M6) que aparecen:**
- **M1** álgebra de objetos / tagless final (proveedor = capacidades; operación = función).
- **M4** función como valor: pipeline puro, HOF, lambda.
- **M5** propagación de eventos (Observer; signals cuando aplica — aquí **no** aplicó).
- **M6** principio rector: asignar el paradigma que gobierna cada subdominio.
</content>
