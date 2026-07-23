## 8. Anclajes bibliográficos usados

Referencias del corpus canónico de la técnica (Capítulo 4) efectivamente invocadas en este análisis:

- **Eden, A. H. & Mens, T. (2006).** *Measuring software flexibility.* Modelo de **costo de evolución**
  adoptado en la Fase 6 (pasos de evolución declarados a priori; métricas `C¹_Classes`, `C^LoC`,
  `C^CC`, `C^Add/LoC`; interpretación asintótica O-grande). Base de §6.
- **Coplien, J. (2000).** *Multi-Paradigm Design for C++.* Principio rector: **el paradigma lo elige
  el dominio, no la preferencia**. Fundamenta M6 y las no-decisiones (§4).
- **Vranić, V. (2009).** Diseño multiparadigma / asignación dominio→paradigma. Refuerza M6 y la
  clasificación de subdominios (§1.2).
- **Narbel, P. (2007).** Composición funcional y Open/Closed por composición (Criterio 2.2). Sustenta
  P1/P3 (pipeline puro) y P5 (Strategy→lambda).
- **Oliveira, B. C. d. S. & Cook, W. R. (2012).** *Extensibility for the masses: Object Algebras.*
  Referencia para el **Expression Problem** en `IInvoiceProvider` (§2, §6). Se cita para **justificar
  por qué NO** se aplica un álgebra de objetos en δ₂ (trabajo por proveedor irreductible).
- **Kallel, S. et al. (2018).** Restricciones arquitectónicas independientes del paradigma;
  complementa el modelo de evaluación (fronteras OO que no se tocan).
- **Heinzl, B. & Schreibmann, V. (2018).** Extensiones funcionales de la notación UML; base del perfil
  (`«pure»`, firmas flecha) usado en los diagramas «después» (§5.3).
- **Motara, M. (2021).** Carencia de notación para construcciones funcionales en UML; motiva el perfil
  ligero (estereotipos `«ValueObject»`, `{immutable}`) anotado en la Fase 5.

**No** se usaron anclajes fuera del corpus QA > 2.0 de la tesis. **No** se introdujeron métricas ad
hoc (p. ej. «Flex-Score»): la Fase 6 se limita a la batería de Eden & Mens (Tabla 4.4).
