## 2. Patrones detectados

Lista de verificación contra `referencia/03-catalogo-patrones.md`. Se reportan los patrones del
catálogo presentes (o sus equivalentes ad-hoc), su forma actual y la tensión OO/FP conocida.

| # cat. | Patrón | Ubicación | Forma actual | Tensión (Expression Problem, etc.) | Mec. |
|---|---|---|---|---|---|
| 1 | **Strategy** (como Context selector) | `providers/provider.context.ts:14` + `providers.module.ts:22` | OO puro: `Record<string, IInvoiceProvider>` resuelto por clave; jerarquía de interfaz | Variación de comportamiento **complejo con estado** (HTTP, caché, auth) → OO correcto (Criterio 2.1). Sin tensión. | M4 |
| — | **Adapter** | `providers/factus/factus.provider.ts:21` | OO puro: `FactusProvider implements IInvoiceProvider` traduce dominio↔Factus | El adaptador encapsula I/O con estado → OO correcto | M6 |
| 5 | **Observer** | `observers/invoice-events.subject.ts:20` + `invoice-observer.interface.ts:38` | OO puro (GoF): subject con lista de observers, `notifyProcessed` en bucle aislado | Fan-out **síncrono** a 1–2 observers; el catálogo sugiere *signals* reactivos (M5), pero aquí no hay grafo de dependencias que lo justifique | M5 |
| 1 | **Strategy → lambda** (observer de un solo método) | `observers/invoice-observer.interface.ts:38` | `IInvoiceObserver` = interfaz de **un método** (`onInvoiceProcessed`) + `name` | Comportamiento **puntual** envuelto en clase `@Injectable`; candidato a HOF (Criterio 2.1) | M4 |
| — | **Template Method** | `observers/email/invoice-email.ts:15` | OO: `abstract InvoiceEmail` + `render()` en subclases; helpers protegidos compartidos | Renderizado **puro** (event → HTML) atrapado en jerarquía; leve | M4 |
| 11/16 | **Factory** (registro de proveedores/observers) | `providers.module.ts:22`, `observers.module.ts:24` | `useFactory` construye el `Record`/array inyectado | Punto de extensión OO por tipos; correcto | M6 |
| 3 | **Iterator (ad-hoc imperativo)** | `factus-request.builder.ts:59-97`, `invoice.entity.ts:76-111` | Bucles `for` mutando arrays acumuladores; **deliberadamente imperativo** (ver comentarios) | Transformación **pura** implementada como andamiaje OO por-instancia; candidato a `map`/pipeline (Criterio 1.2) | M4 |
| 8 | **Almost Compositional (lectura defensiva)** | `factus-response.reader.ts:17-44` | Cascada `??` imperativa que arma `IssueResult` vía setters | Parseo puro `response → IssueResult`; mutabilidad accidental en el objeto de valor | M4 |

### Observaciones de tensión

- **Expression Problem en `IInvoiceProvider`** (locus principal). Dos ejes de crecimiento:
  - **Nuevos tipos** (proveedores: Alegra, Siigo…) → OO subtype polymorphism lo absorbe en `O(1)`
    (una clase nueva + registro). Es el eje que el dominio **sí** espera crecer → OO es correcto
    (Criterio 2.2).
  - **Nuevas operaciones** en el contrato (p. ej. `issueCreditNote`) → obliga a tocar la interfaz
    **y cada** adaptador: `O(|proveedores|)`. Es el eje clásicamente costoso en OO. **Pero** el
    trabajo por proveedor es I/O HTTP genuinamente distinto: un álgebra de objetos / *tagless final*
    (M1) **no lo eliminaría**. Se documenta la tensión y se concluye, con honestidad, que aquí **no**
    procede la reformulación (ver Fase 6, δ₂).
- **Mutabilidad accidental** en `IssueResult` (`domain/issue-result.ts`): objeto de **valor** sin
  identidad construido por cascada de setters. Es la desviación más clara respecto del Criterio 1.1
  (valor → inmutable). Candidato inequívoco (decisión autónoma).
- **Pureza atrapada en andamiaje OO** en `FactusRequestBuilder` / `FactusResponseReader`: funciones
  puras `Invoice → FactusBillRequest` y `Response → IssueResult` implementadas como clases
  por-instancia con estado (`this.invoice`, `this.response`). Candidato a módulo funcional (M4).
