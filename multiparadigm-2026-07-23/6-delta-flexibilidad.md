# 6. Delta de flexibilidad

> Modelo de Eden & Mens (2006). Las dos versiones comparadas son: **(A) línea
> base monoparadigma** = un `IProvider` monolítico con una operación por método
> (el diseño previo a la técnica, `772aa78`), y **(B) diseño multiparadigma** =
> tagless final vigente. Se mide el costo de introducir la nota crédito en cada
> versión. Comparten lenguaje, comportamiento y suite de pruebas.

## 6.1 Pasos de evolución declarados (fijados ANTES de medir)

| Paso | Descripción | Dimensión |
|---|---|---|
| **δ₁** | Nueva **operación** sobre los tipos existentes: emitir nota crédito (`issueCreditNote`) | Extensibilidad por operaciones |
| **δ₂** | Nuevo **tipo/dato** de dominio: entidad `CreditNote` + VO `CreditNoteResult` | Extensibilidad por tipos |
| **δ₃** | Nueva **variante** de mapeo puntual: traducción Factus de nota crédito | Puntos de variación |

Se separan dos sub-costos de δ₁: **orquestación** (obtener payload → transportar
→ leer respuesta) y **traducción** específica del proveedor (mapeo de formato).

## 6.2 Por métrica

### `C¹_Classes(δ)` — módulos (clase/función) añadidos o modificados

| Paso | Dimensión | (A) Línea base monoparadigma | (B) Multiparadigma | Δ | Veredicto O-grande |
|---|---|---|---|---|---|
| δ₁ — **orquestación** | Extensibilidad/op | Método `issueCreditNote()` en **cada** proveedor: **1 + \|N\|** módulos modificados | **1** función nueva en `provider.operations.ts` (proveedores intactos) | ↓ | **O(\|N\|) → O(1)** |
| δ₁ — **traducción** | Extensibilidad/op | 1 mapeo por proveedor: **\|N\|** | 1 builder+reader por proveedor: **\|N\|** (aditivo) | = | O(\|N\|) (irreducible) |
| δ₂ | Extensibilidad/tipo | 2 clases nuevas (entidad+VO) | 2 clases nuevas (reusando VOs) | = | O(1) (OO favorecido) |
| δ₃ | Puntos de variación | 1 función de mapeo | 1 función pura + secciones reusadas | ≈ | O(1) |

### `C^LoC(δ)` — líneas tocadas (aprox., implementación real)

| Paso | (A) Línea base | (B) Multiparadigma | Comentario |
|---|---|---|---|
| δ₁ orquestación | ~15 LoC × \|N\| (duplicadas por proveedor) | ~9 LoC (una vez) | La orquestación deja de duplicarse |
| δ₁ traducción | ~90 LoC × \|N\| | ~90 LoC × \|N\| | Conocimiento de dominio irreducible |
| δ₂ | ~210 añadidas | ~210 añadidas | Igual (OO en ambas) |
| δ₃ | ~120 añadidas | ~90 añadidas + ~30 extraídas/reusadas | Reuso de secciones baja LoC nuevas |

### `C^Add/LoC(δ)` — LoC solo de módulos nuevos

Ambas versiones crean módulos nuevos de tamaño comparable para δ₂/δ₃; la
diferencia decisiva está en δ₁-orquestación, donde (B) **no crea código por
proveedor** para la orquestación.

> No se cronometró `t(δ)` (una sola implementación, sin repeticiones controladas):
> se marca **N/A** para no inventar datos.

## 6.3 Conclusión por dimensión

- **Extensibilidad (operaciones).** La técnica desplaza el costo de **orquestación**
  de `O(\|N\|)` a `O(1)`: `issueCreditNote` se escribe una vez y ningún proveedor
  existente se modifica. El costo de **traducción** por proveedor permanece
  `O(\|N\|)` aditivo — es conocimiento de dominio irreducible (mapear el formato
  de Factus **exige** escribir el mapeo de Factus). Delta honesto: mejora
  asintótica **parcial**, localizada en la orquestación.
- **Extensibilidad (tipos).** Sin cambio de clase: crear la entidad y el VO es
  `O(1)` en ambas; la técnica sólo aporta **reuso** de los objetos de valor
  (menos LoC nuevas), no un salto asintótico.
- **Puntos de variación.** La extracción de `factus-sections` reduce las LoC
  nuevas del mapeo (reuso), sin cambio de clase de complejidad.

## 6.4 Veredicto

**Sí hay un salto `O(\|N\|) → O(1)`**, y es exactamente el que la corrida
`2026-07-22` (P6, tagless final) declaró que se materializaría cuando
proliferaran las operaciones: **añadir la operación de nota crédito no obliga a
modificar `issueInvoice` ni a los proveedores existentes en su orquestación**.
El límite honesto, ya anotado entonces, se confirma: **el mapeo de payloads por
proveedor sigue siendo `O(\|N\|)` en LoC aditivas**, porque es dominio
irreducible. Ningún otro paso se degrada.
