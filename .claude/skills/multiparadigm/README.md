# multiparadigm-agent

Instrumento agéntico de la **Técnica de Diseño Multiparadigma FP/OO — Enfoque Híbrido Orientado
a la Flexibilidad** (Vega Noguera, Mosquera Navarro; director: PhD. Julio Ariel Hurtado Alegría;
Universidad del Cauca, 2026). Corresponde a la **fase 2** (prueba de concepto agéntica) del
estudio de caso del Capítulo 5 de la monografía y responde **RQ-C4**.

## Punto de entrada

> **Lee primero [`agent.md`](agent.md).** Es el único punto de entrada del comando
> `/multiparadigm`. Orquesta las seis fases, los tres modos de decisión y el flujo de aplicación
> bajo aprobación.

Cuando el usuario ejecuta `/multiparadigm` sobre un repositorio, el agente:

1. **Detecta** lenguaje, balance OO/FP y subdominio.
2. **Reporta** los patrones del catálogo detectados.
3. **Reporta** las reglas de negocio implícitas con paradigma sugerido.
4. **Aplica** los criterios de la Tabla 4.1 y los mecanismos M1–M6 a cada hallazgo.
5. **Propone** una refactorización (diff + cambios anticipados absorbidos).
6. **Calcula** el delta de flexibilidad por dimensión (modelo de Eden & Mens).

Cada modificación de código se entrega como **propuesta revisable** (auditoría humana universal);
con aprobación, el agente la **aplica al working tree** y ejecuta las pruebas para verificar que
el comportamiento se preserva. **Ningún cambio entra sin revisión humana.**

## Estructura

```
multiparadigm-agent/
├── agent.md                       # PUNTO DE ENTRADA — orquestación del comando
├── README.md                      # este archivo
└── referencia/                    # fuente de verdad conceptual (Capítulo 4)
    ├── 01-criterios-decision.md   # Tabla 4.1 y criterios por dimensión (§4.2)
    ├── 02-perfil-uml.md           # perfil UML ligero + detectores de paradigma (§4.3)
    ├── 03-catalogo-patrones.md    # 16 patrones, mecanismos M1–M5, reglas de negocio (§4.4)
    ├── 04-modelo-evaluacion.md    # modelo de costo de evolución Eden & Mens (§4.5)
    ├── 05-guia-aplicacion.md      # guía metodológica de 6 pasos (§4.6)
    └── 06-formato-salida.md       # plantilla Markdown obligatoria del reporte
```

## Principios innegociables

- La asignación de paradigma la decide el **dominio**, no la preferencia (Coplien 2000).
- **Toda decisión cita un criterio** de la Tabla 4.1 (trazabilidad *criterio → decisión*).
- **Solo el modelo de Eden & Mens** para medir flexibilidad; no se inventan métricas.
- **Auditoría humana universal**: ningún cambio se aplica sin aprobación.

## Relación con el skill legacy

El directorio `../skills/legacy-multiparadigm-skill/` es la **versión previa** del comando
(adaptadores para Claude, Copilot, Cursor y Grok/ChatGPT). Se conserva como referencia histórica.
Este `multiparadigm-agent/` es la versión vigente, alineada con los capítulos 4 y 5 de la
monografía; en particular, **descarta el «Flex-Score» agregado del legacy** por no formar parte
de la técnica y usa exclusivamente el modelo de costo de evolución de la Tabla 4.4.

## Fuente

Capítulos 4 y 5 de la monografía (`../latex/chapters/cap4.tex`, `../latex/chapters/cap5.tex`).
```
