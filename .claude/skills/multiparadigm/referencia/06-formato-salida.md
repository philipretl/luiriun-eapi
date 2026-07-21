# 06 — Formato de salida obligatorio

> Plantilla Markdown del reporte que produce `/multiparadigm`. **No omitas secciones**; si una no
> aplica, escribe «N/A — motivo». Los diffs y el código «después» se muestran, pero **no se
> aplican al working tree hasta que el humano apruebe** (ver `agent.md` §4).

```markdown
# Reporte multiparadigma — `<archivo o módulo>`

> Lenguaje: <lenguaje y versión> · Subdominio: <subdominio> · Generado por /multiparadigm

## 1. Detección

- Lenguaje y versión: <…>
- Framework / runtime: <…>
- Señales OO detectadas: <lista breve>
- Señales FP detectadas: <lista breve>
- Balance de paradigma: <0.0–1.0> (<interpretación>)
- Subdominio(s) y paradigma que gobierna (M6): <…>

### 1.1 Diagrama(s) de línea base — estado «antes» (obligatorio)

Uno o varios diagramas en **Mermaid** que retratan el módulo **tal como se encuentra**, antes de
intervenir, en **UML estándar neutro**: una foto de ingeniería inversa **sin la notación de la
técnica**. Diagrama de **clases** para la estructura; diagrama de **secuencia** cuando haya
colaboración asíncrona / Observer / colas / AST. **No** anotes el perfil de la técnica
(`<<pure>>`, `<<ValueObject>>`, `{immutable}`, …) ni reglas (R1, R2…), mecanismos (M1–M6) o
criterios: eso pertenece al «después» (Fase 5) y sesgaría la comparación. Solo UML estándar:
clases, `<<interface>>`, atributos, operaciones y relaciones. **Un diagrama por subdominio
independiente**; es la línea base visual contra la que la Fase 6 muestra la variación.

```mermaid
classDiagram
  %% UML estándar neutro — SIN perfil de la técnica
  class NombreClase {
    -atributo Tipo
    +operacion(param) Tipo
  }
  class UnaInterfaz {
    <<interface>>
    +contrato() Tipo
  }
  UnaInterfaz <|.. NombreClase
  NombreClase --> Colaborador
```

## 2. Patrones detectados

| # | Patrón (catálogo) | Ubicación | Forma actual | Tensión (Expression Problem, etc.) | Mec. |
|---|---|---|---|---|---|
| … |

## 3. Reglas de negocio

| # | Regla (lenguaje natural) | Ubicación | Mezcla con mecánica | Paradigma sugerido | Por qué |
|---|---|---|---|---|---|
| … |

## 4. Aplicación de la técnica

| Hallazgo | Criterio (Tabla 4.1) | Mecanismo (M1–M6) | Estereotipo(s) UML | Modo (autónomo/guiado) |
|---|---|---|---|---|
| … |

## 5. Propuesta de refactorización

### 5.1 Diff conceptual
(Antes vs. después, módulo por módulo, en viñetas breves.)

### 5.2 Código «después»
```<lenguaje>
// código refactorizado, con estereotipos del perfil UML como comentarios
```

### 5.3 Cambios anticipados absorbidos
Para cada paso de evolución declarado (o los tres estándar: nueva operación, nuevo tipo/dato,
nueva variante):
1. **<paso>**: dónde ocurriría en el nuevo diseño · archivos tocados · LoC modificadas vs añadidas.

## 6. Delta de flexibilidad

### 6.1 Pasos de evolución declarados
(Lista fijada **antes** de medir — Eden & Mens.)

### 6.2 Por métrica (Tabla 4.4)
| Paso | Dimensión | Línea base | Multiparadigma | Δ | Veredicto O-grande |
|---|---|---|---|---|---|
| … |
(Una tabla por métrica: C¹_Classes, C^LoC, C^CC, C^Add/LoC, t(δ).)

### 6.3 Conclusión por dimensión
- Extensibilidad: <…, anclado a Eden & Mens 2006>
- Modularidad: <…, anclado a Kallel 2018>
- Puntos de variación: <…, anclado a Heinzl & Schreibmann 2018>

### 6.4 Veredicto
- [ ] La refactorización desplaza al menos un paso de `O(|N|)` a `O(1)` sin degradar los demás.
- [ ] No hay mejora asintótica; categoría «No aplica» sugerida.
- [ ] La refactorización degrada la flexibilidad; revisar criterios.

## 7. Métricas del proceso agéntico

- Propuestas por fase: <…>
- Decisiones autónomas vs guiadas: <n / m>
- Tasa de aceptación en auditoría: <aprobadas / propuestas>
- Intervenciones humanas por paso de evolución: <…>

## 8. Anclajes bibliográficos usados

<Lista breve: Eden & Mens 2006, Kallel 2018, Coplien 2000, Narbel 2007, Oliveira & Cook 2012, …>
```
