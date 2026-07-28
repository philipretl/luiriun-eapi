# 06 — Formato de salida obligatorio (artefactos en disco)

> La salida de `/multiparadigm` **no es texto de consola**: es un **directorio versionado** de
> artefactos, al estilo OpenSpec. La consola imprime **solo** un resumen breve + la **ruta** del
> directorio. Así queda un registro auditable de *qué se analizó, qué se encontró, qué diagramas y
> qué se piensa hacer*. Los diffs y el código «después» se escriben en archivos, pero **no se
> aplican al working tree hasta que el humano apruebe** (ver `agent.md` §4).

---

## Directorio de salida

Crea en la **raíz del repo**:

```
multiparadigm-<YYYY-MM-DD>/        (si ya existe, añade sufijo -2, -3, …)
```

Queda **rastreado por git** (no lo añadas a `.gitignore`). **No** hagas commit salvo que el
usuario lo pida (regla dura #11).

### Estructura

```
multiparadigm-<fecha>/
├── README.md              # Índice / entrada de auditoría: alcance · estado · enlaces · resumen
├── 1-deteccion.md         # Fase 1: balance + subdominios + diagramas de línea base embebidos
├── 2-patrones.md          # Fase 2 (tabla)
├── 3-reglas-negocio.md    # Fase 3 (tabla)
├── 4-aplicacion.md        # Fase 4 (tabla: hallazgo·criterio·mecanismo·estereotipo·modo)
├── 5-refactorizacion.md   # Fase 5: diff conceptual + código «después» + cambios absorbidos
├── 6-delta-flexibilidad.md# Fase 6: tablas por métrica + veredicto O-grande
├── 7-metricas-proceso.md  # Fase 7: métricas del proceso agéntico (RQ-C4)
├── 8-bibliografia.md      # Fase 8: anclajes usados
├── tasks.md               # "Qué se piensa hacer": propuestas · modo · criterio · estado
└── diagrams/
    └── <modulo>/
        ├── baseline-clases.mmd      # fuente Mermaid (UML estándar neutro)
        ├── baseline-clases.svg      # imagen renderizada
        ├── baseline-secuencia.mmd   # si el subdominio lo amerita
        ├── baseline-secuencia.svg
        ├── after-clases.mmd         # tras Fase 5 aprobada (con perfil de la técnica)
        └── after-clases.svg
```

Un subdirectorio `diagrams/<modulo>/` por cada módulo/subdominio analizado.

---

## Diagramas: fuente `.mmd` + imagen `.svg` renderizada

Cada diagrama se emite en **dos** archivos: el fuente Mermaid `.mmd` y su **imagen SVG
renderizada**. La foto de **línea base** va en UML estándar neutro (sin el perfil de la técnica,
ver `02-perfil-uml.md`); el diagrama **«después»** sí lleva el perfil.

1. Escribe el `.mmd`.
2. Renderízalo a SVG con **mermaid-cli**:
   ```bash
   npx -y @mermaid-js/mermaid-cli -i diagrams/<modulo>/baseline-clases.mmd \
       -o diagrams/<modulo>/baseline-clases.svg
   ```
   o corre el helper `scripts/render-mmd.sh <multiparadigm-dir>` (renderiza **todos** los `.mmd`).
3. Si mermaid-cli **no está disponible** (sin red / sin Chromium), deja el `.mmd`, **no falles**, y
   registra el pendiente en `README.md` con el comando exacto. **Nunca** marques un diagrama como
   renderizado si el `.svg` no existe.

Los `.md` **embeben** la imagen y enlazan el fuente:

```markdown
![Clases — <modulo> (antes)](diagrams/<modulo>/baseline-clases.svg)
Fuente: [`baseline-clases.mmd`](diagrams/<modulo>/baseline-clases.mmd)
```

---

## Plantillas por archivo

### `README.md` — índice / entrada de auditoría
```markdown
# Multiparadigma — <fecha>
> Alcance: <módulos/paths> · Lenguaje: <…> · Estado: análisis | propuesto | aplicado · /multiparadigm

## Qué se analizó
- <módulo> — <subdominio> — [detección](1-deteccion.md)

## Qué se encontró (resumen)
- Patrones: <n> · Reglas de negocio: <n> · Propuestas: <n> (<autónomas>/<guiadas>)

## Diagramas (línea base)
- <módulo> — ![clases](diagrams/<modulo>/baseline-clases.svg)

## Qué se piensa hacer
Ver [tasks.md](tasks.md). <Pendientes de render, si los hay, con su comando.>

## Índice
1. [Detección](1-deteccion.md) · 2. [Patrones](2-patrones.md) · 3. [Reglas](3-reglas-negocio.md)
4. [Aplicación](4-aplicacion.md) · 5. [Refactorización](5-refactorizacion.md)
6. [Delta](6-delta-flexibilidad.md) · 7. [Métricas](7-metricas-proceso.md) · 8. [Bibliografía](8-bibliografia.md)
```

### `tasks.md` — qué se piensa hacer
```markdown
# Propuestas y estado

| # | Propuesta | Módulo · archivo | Modo | Criterio (Tabla 4.1) | Estado |
|---|---|---|---|---|---|
| P1 | <descripción corta> | `<archivo>` | autónoma/guiada | <…> | ⏳ pendiente · ✅ aprobada · 🚀 aplicada · ❌ rechazada |

- [ ] **P1** — <qué hace> — aplica a `<archivo>`
```

### `1-deteccion.md` … `8-bibliografia.md`
El contenido de las secciones 1–8 de la técnica, **una fase por archivo**. La sección 1 embebe los
diagramas de línea base (imágenes `.svg`). Estructura de cada sección:

```markdown
## 1. Detección
- Lenguaje y versión · Framework / runtime
- Señales OO · Señales FP · Balance de paradigma <0.0–1.0> (<interpretación>)
- Subdominio(s) y paradigma que gobierna (M6)

### 1.1 Diagrama(s) de línea base — estado «antes» (obligatorio)
UML **estándar neutro**, ingeniería inversa **sin la notación de la técnica** (nada de `<<pure>>`,
`<<ValueObject>>`, `{immutable}`, reglas R*, mecanismos M*, criterios ni O-grande: eso sesga la
comparación y pertenece al «después»). Solo clases, `<<interface>>`, atributos, operaciones y
relaciones. Un diagrama por subdominio independiente. Embebe cada `.svg` y enlaza su `.mmd`.

![Clases — <modulo> (antes)](diagrams/<modulo>/baseline-clases.svg)
```

```markdown
## 2. Patrones detectados
| # | Patrón (catálogo) | Ubicación | Forma actual | Tensión (Expression Problem, etc.) | Mec. |
|---|---|---|---|---|---|
```

```markdown
## 3. Reglas de negocio
| # | Regla (lenguaje natural) | Ubicación | Mezcla con mecánica | Paradigma sugerido | Por qué |
|---|---|---|---|---|---|
```

```markdown
## 4. Aplicación de la técnica
| Hallazgo | Criterio (Tabla 4.1) | Mecanismo (M1–M6) | Estereotipo(s) UML | Modo (autónomo/guiado) |
|---|---|---|---|---|
```

```markdown
## 5. Propuesta de refactorización
### 5.1 Diff conceptual  (antes vs. después, módulo por módulo, viñetas breves)
### 5.2 Código «después»  (con estereotipos del perfil como comentarios)
### 5.3 Diagrama(s) «después»  (con perfil de la técnica; enlaza diagrams/<modulo>/after-*.svg)
### 5.4 Cambios anticipados absorbidos  (por paso: dónde · archivos tocados · LoC mod vs añadidas)
```

```markdown
## 6. Delta de flexibilidad
### 6.1 Pasos de evolución declarados (fijados ANTES de medir — Eden & Mens)
### 6.2 Por métrica (una tabla por métrica: C¹_Classes, C^LoC, C^CC, C^Add/LoC, t(δ))
| Paso | Dimensión | Línea base | Multiparadigma | Δ | Veredicto O-grande |
|---|---|---|---|---|---|
### 6.3 Conclusión por dimensión (extensibilidad · modularidad · puntos de variación)
### 6.4 Veredicto (¿algún paso pasa de O(|N|) a O(1) sin degradar los demás?)
```

```markdown
## 7. Métricas del proceso agéntico
- Propuestas por fase · Decisiones autónomas vs guiadas · Tasa de aceptación · Intervenciones humanas
- **Paridad de diagramas:** `k/k` módulos intervenidos con su «después» (debe ser total; si no, lista
  los pendientes con su comando de render)
```

```markdown
## 8. Anclajes bibliográficos usados
<Eden & Mens 2006 · Kallel 2018 · Coplien 2000 · Narbel 2007 · Oliveira & Cook 2012 · …>
```

---

## Regla — completitud de archivos

**No omitas archivos.** Si una sección no aplica, créala igualmente con «N/A — motivo». El
directorio debe ser autocontenido y auditable sin necesidad de releer la conversación de consola.

## Regla — paridad de diagramas `baseline ↔ after` (obligatoria)

**Todo módulo intervenido en la Fase 5 debe tener su diagrama «después».** Por cada módulo `<m>` que
reciba una propuesta aprobada/aplicada (o código «después» concreto) existen, como mínimo:

```
diagrams/<m>/baseline-clases.{mmd,svg}   # foto neutra (Fase 1)
diagrams/<m>/after-clases.{mmd,svg}      # con el perfil de la técnica (Fase 5) — OBLIGATORIO
```

- La cláusula «si procede» **no exime** el `after`: si el módulo se modifica, su «después» es
  obligatorio y se **embebe** en `5-refactorizacion.md` §5.3.
- **Chequeo de paridad antes de cerrar:** para cada módulo con `baseline-*.svg` que haya sido tocado,
  verifica que existe su `after-clases.svg` (o el pendiente de render anotado en `README.md` con el
  comando). Reporta `k/k módulos con «después»` en `README.md`. Si falta alguno, genéralo antes de
  entregar. **Nunca** marques un `.svg` como renderizado si el archivo no existe.
- Módulos **no** intervenidos no requieren `after` (solo `baseline`). Un `after` sin cambios reales de
  diseño es ruido: la regla exige paridad **solo** para lo que se tocó.
