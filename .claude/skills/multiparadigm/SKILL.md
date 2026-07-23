---
name: multiparadigm
description: Analiza y refactoriza código bajo el enfoque multiparadigma FP/OO de la técnica Vega-Mosquera-Hurtado (Universidad del Cauca, 2026). Detecta patrones, separa reglas de negocio, propone (y con aprobación aplica) una refactorización, y mide el delta de flexibilidad antes/después en extensibilidad, modularidad y puntos de variación con el modelo de Eden & Mens. Usar cuando el usuario escriba `/multiparadigm`, pida "análisis multiparadigma", "refactorización multiparadigma", "cómo mejoraría la flexibilidad de este código", "hibridar OO y FP", o entregue un fragmento OO o FP puro para hibridarlo.
allowed-tools: Read, Grep, Glob, Edit, Write, Bash
---

# Skill: /multiparadigm

Este skill codifica la *Técnica de Diseño Multiparadigma FP/OO* (Vega Noguera, Mosquera Navarro;
director PhD. Julio Ariel Hurtado Alegría; Universidad del Cauca, 2026) como agente que aplica la
técnica sobre el repositorio actual.

## Procedimiento

1. **Lee `agent.md`** (en esta misma carpeta). Es el punto de entrada: orquesta las seis fases,
   los tres modos de decisión y el flujo de aplicación bajo aprobación.
2. **Lee, a demanda, los documentos de `referencia/`** que cada fase necesite (son la fuente de
   verdad conceptual; no inventes criterios ni métricas fuera de ellos).
3. **Ejecuta las seis fases en orden** (Detección → Patrones → Reglas de negocio → Aplicación de
   la técnica → Refactorización → Delta de flexibilidad) y **escribe la salida como artefactos** en
   un directorio `multiparadigm-<fecha>/` en la raíz del repo (reporte por fases, `tasks.md` y
   diagramas UML `.mmd`+`.svg` renderizados), según `referencia/06-formato-salida.md`. En la
   consola, solo un resumen + la ruta del directorio.
4. **Auditoría humana universal:** ningún cambio se aplica sin aprobación explícita. Con
   aprobación, aplica al working tree y corre las pruebas existentes para verificar que el
   comportamiento se preserva. No hagas commit ni push salvo que el usuario lo pida.

## Argumentos

- `/multiparadigm` — analiza el repo actual (limita a `src/` o equivalente).
- `/multiparadigm <ruta>` — analiza un archivo o directorio.
- `/multiparadigm --domain "<texto>"` — aporta contexto de dominio.
- `/multiparadigm --deltas <archivo>` — usa una lista declarada de pasos de evolución.
- `/multiparadigm --dry-run` — escribe el directorio de artefactos; no modifica el código fuente.
- `/multiparadigm --no-render` — genera los diagramas `.mmd` pero omite el render SVG (mermaid-cli).
- `/multiparadigm --target <lang>` — propone la refactorización en otro lenguaje multiparadigma.

Si no hay argumentos y el repo es ambiguo (lenguaje o dominio poco claros), pregunta una vez
antes de analizar.
