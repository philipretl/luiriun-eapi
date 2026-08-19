## 4. Aplicación de la técnica

| Hallazgo | Criterio (Tabla 4.1) | Mecanismo (M1–M6) | Estereotipo(s) UML | Modo |
|---|---|---|---|---|
| Añadir Matias como proveedor sin tocar el núcleo | 2.2 híbrido (Expression Problem: eje de tipos) | **M1** álgebra / tagless-final | `«algebra»` (instancia), `«module»` | autónoma |
| Traducción dominio→Matias (factura/NC) | 3.1 modularidad · 2.1 datos vs comportamiento | **M4** pipeline puro por composición | `«pure»`, `«module»` | autónoma |
| Cálculo de montos (R-02) | 1.2 transformación sin identidad | **M4** función pura | `«pure»` | autónoma (G4 confirma responsabilidad) |
| Secciones compartidas (cliente/líneas/pagos) | 3.1 modularidad (reúso) | **M4** funciones puras compartidas | `«pure»`, `«module»` | autónoma |
| Numeración persistida (R-01) | 1.1 identidad vs valor (entidad con ciclo de vida) | **M2** entidad/servicio con estado + efecto atómico | `«entity»`, `«service»` | guiada (G2) |
| Autenticación PAT | 2.3 aislamiento de dependencia externa | **M2** adaptador (servicio) | `«service»` | guiada (G1) |
| Referencia de corrección / defaults de código | 3.1 modularidad · variación controlada | **M4** + extensión mínima del modelo canónico | `«pure»`, `«ValueObject»` (defaults) | guiada (G3) |

Todas las decisiones citan criterio y mecanismo (trazabilidad *criterio → decisión*). Las cuatro decisiones **guiadas** (G1–G4) se resolvieron con el desarrollador antes de aplicar (ver README). Las asignaciones de paradigma siguen a **M6**: el subdominio elige el paradigma (numeración=OO con estado; montos/traducción=FP puro).
