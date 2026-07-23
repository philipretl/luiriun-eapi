## 3. Reglas de negocio implícitas

Heurísticas de `referencia/03-catalogo-patrones.md` §Reglas de negocio: constantes mágicas,
validaciones embebidas, cálculos que mezclan fórmula con orquestación, máquinas de estado implícitas.

| # | Regla (lenguaje natural) | Ubicación | Mezcla con mecánica | Paradigma sugerido | Por qué |
|---|---|---|---|---|---|
| R1 | Valores por defecto del payload DIAN/Factus: documento `01`, tipo de operación `10`, `send_email=true`, país `CO`, unidad de medida `94`, código estándar `999`, pago de contado (forma `1`, método `10`) | `factus-request.builder.ts:24-95` | **Media** — dispersos como `?? '01'`, `?? '10'` dentro del armado | **FP** (tabla/const pura + función `applyDianDefaults`) | Es política de datos pura; extraerla la hace visible y testeable sin tocar el armado |
| R2 | El rango de numeración a usar es el activo cuyo documento contiene «factura de venta» | `factus.provider.ts:80-89` | **Alta** — el criterio de negocio está incrustado en el `for` sobre la respuesta HTTP + caché | **FP** (predicado puro `isActiveSalesRange`) sobre estructura OO de fetch | Separa la regla (qué rango) de la mecánica (fetch + caché TTL) |
| R3 | No se puede eliminar/cancelar una factura ya **validada por la DIAN** (`ISSUED`) | `invoice.service.ts:118-124` | **Media** — `if status === ISSUED → Conflict` en el flujo de borrado | **OO** (transición de máquina de estado sobre la entidad) | Es una regla de ciclo de vida de la entidad; pertenece al dominio con identidad |
| R4 | `DELETE` es idempotente: un `404` del proveedor igual cancela localmente (objetivo ya cumplido) | `invoice.service.ts:129-146` | **Media** — mezclada con el manejo de `ProviderRequestError` | Híbrido (política pura de clasificación de error + efecto OO) | La decisión «404 ⇒ éxito» es pura; el efecto (persistir CANCELLED) es OO |
| R5 | Idempotencia por `idempotencyKey`: si ya existe, no re-encolar (deduplicado) | `invoice.service.ts:61-71` | **Baja** — bien encapsulada en `enqueue` | OO (orquestación) | Ya está en su frontera correcta |
| R6 | Política de reintentos: `attempts=5`, backoff exponencial `3000ms`; último intento ⇒ `FAILED` | `invoice.service.ts:88-95`, `invoice-issue.processor.ts:76,85` | **Media** — constantes mágicas repartidas entre `enqueue` y el processor | FP (config/const nombrada) | Extraer a constantes de política evita divergencia entre encolado y consumo |
| R7 | Formateo de montos: cantidades/precios a `toFixed(2)`; moneda COP sin decimales | `factus-request.builder.ts:99-101`, `email/invoice-email.ts:35-44` | **Baja** — helpers privados | FP (funciones puras de formato) | Ya son puras; solo conviene centralizarlas para reuso |
| R8 | Si el destinatario (cliente/vendedor) no tiene email, se omite el envío | `email/customer-invoice-email.observer.ts:20`, `seller-...observer.ts:20` | **Baja** — guardas al inicio del observer | FP (predicado) / OO (observer) | Guarda puntual; correcta donde está |

### Síntesis

- Las reglas **más mezcladas** (R1, R2) viven en la traducción a Factus y son **puras** por
  naturaleza → refuerzan la propuesta de convertir el ETL en pipeline funcional con la política de
  defaults extraída (P1, P6).
- R3 es una regla de **ciclo de vida de entidad** → se queda en OO (Criterio 1.1); no se toca.
- R6 (constantes de reintento) es una mejora de **modularidad** barata y de bajo riesgo.
