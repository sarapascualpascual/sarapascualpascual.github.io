# Instrucciones para agentes

## Contenido del CV: fuente única

El contenido está en `data/cv.json` e `index.html` lo genera `scripts/build.mjs`. No edites el contenido directamente en `index.html`: cambia los datos o la plantilla de `scripts/build.mjs` y regenera con `node scripts/build.mjs`. La GitHub Action «Generar CV» regenera y publica en cada push a `main` y el día 1 de cada mes. Si cambias `assets/site.js` o `assets/site.css`, sube `JS_VERSION` o `CSS_VERSION` en `scripts/build.mjs`.

## Regla global de UX — Diez principios de interfaz (CEO, 30/11/2026 · STU-67)

Son criterios de aceptación de cualquier cambio que cree o modifique interfaz. Se comprueban a 390 px (móvil), 820 px (tablet) y 1440 px (ordenador). Un criterio solo se da por cumplido tras observar el comportamiento real (Playwright con medición del DOM, o dispositivo). Leer el código no basta; si no se ha podido observar, se informa «NO VERIFICADO». Si un principio no aplica a una pantalla, se indica «NO APLICA» y el motivo.

1. **UX-01 · Acciones principales en posición estable.** El botón principal ocupa el mismo sitio y orden en todas las pantallas y pasos de un flujo (por ejemplo, siempre abajo a la derecha en escritorio y abajo a todo el ancho en móvil). No se intercambia con el secundario ni cambia de lado entre pasos.
2. **UX-02 · Etiqueta permanente encima del campo.** Cada campo tiene una etiqueta visible encima, asociada (`<label for>` o `aria-labelledby`). El placeholder solo da un ejemplo; nunca sustituye a la etiqueta.
3. **UX-03 · Errores específicos y accionables.** El mensaje dice qué ha fallado, en qué campo y cómo arreglarlo. Aparece junto al campo (`aria-invalid` y `aria-describedby`) y el foco va al primer error. Están prohibidos «Error» o «Algo salió mal» sin más.
4. **UX-04 · Conservar el scroll y el contexto.** Volver atrás, cerrar un modal o guardar devuelve al mismo punto. Se conservan filtros, pestañas, búsqueda y grupos abiertos. Solo se sube arriba al entrar en una página nueva.
5. **UX-05 · Progreso visible en procesos de varios pasos.** Se muestra «Paso N de M», o un indicador equivalente con nombre accesible, y se puede volver al paso anterior sin perder lo introducido.
6. **UX-06 · Estado seleccionado inconfundible.** Se distingue con borde y con icono o marca, además del color; nunca solo con el color. Lleva el estado ARIA correspondiente (`aria-selected`, `aria-pressed`, `aria-current` o `aria-checked`).
7. **UX-07 · Acciones destructivas separadas.** Borrar o eliminar no está junto al botón principal: va separado por espacio o en otra zona, y con estilo de peligro. Lleva «Deshacer» o confirmación según la regla del producto.
8. **UX-08 · Estados vacíos que enseñan y proponen.** Una lista o un panel vacío dice qué contendrá y ofrece la acción para empezar. Nunca un área en blanco ni un «No hay datos» sin salida.
9. **UX-09 · Explicar por qué algo está deshabilitado.** Junto a un control deshabilitado se ve el motivo y qué falta para activarlo, en texto cercano o en un tooltip accesible por teclado (`aria-describedby`). Mejor aún: permitir pulsar y explicar lo que falta.
10. **UX-10 · Longitud de línea cómoda.** El texto corrido mide entre 45 y 75 caracteres por línea en escritorio y tablet (`max-width` ≈ 65ch en párrafos, ayudas y avisos). Esto no se aplica a tablas ni a cifras.

**Comprobación:** la QA de interfaz registra, para cada principio aplicable, el resultado CUMPLE / NO CUMPLE / NO VERIFICADO / NO APLICA y la evidencia (captura o medición) en cada uno de los tres tamaños. Un fallo de UX-02, UX-03, UX-07 o UX-09 en un flujo de alta, pago, importación o borrado bloquea la entrega. Los demás principios generan una tarea en Linear con su ID de principio.

## Estándar ampliado de calidad de producto (CEO, 30/11/2026)

La fuente canónica es el estándar del repo privado de Studio (`sarapascualpascual/studio`). Estándares de producto y diseño: https://github.com/sarapascualpascual/studio/blob/e887fef4551062e1bf18121989432c9c92e1b1bd/standards/PRODUCT_QUALITY_STANDARD.md (SHA fijado). En local, usa una copia de studio solo si su HEAD coincide con ese SHA; en nube y T3, léelo por URL. La URL requiere acceso autenticado a GitHub (sesión con permisos o `gh api`); si no hay acceso, pide la copia local con HEAD igual al SHA fijado. Allí están el detalle, los valores de referencia y cómo verificar cada ID. Aquí se aplican como criterios de aceptación, con verificación real a 390, 820 y 1440 px y con `prefers-reduced-motion`.

- **MOT-01…24, motion y principios de animación** (staging, pose a pose, slow in/out, squash and stretch y anticipación solo en gestos directos o hitos poco frecuentes, seguimiento y arcos, acción secundaria, ritmo ágil, feedback exagerado solo en momentos clave, solid drawing, appeal) **y LAW-01…06, leyes de UX** (Fitts con áreas grandes, Hick, Miller, Doherty 400 ms, Postel: entrada tolerante, salida canónica, nada descartado en silencio; Jakob). Reglas base de motion:
  - Feedback en menos de 100 ms y resultado percibido en 400 ms como máximo, con pulso de éxito discreto.
  - Expandir el elemento en lugar de sustituirlo.
  - Desplegables de 150 a 250 ms; las salidas, más rápidas que las entradas.
  - Popovers desde su activador, con escala inicial de ≈ 0,95.
  - Curvas ease-out, sin rebotes en el uso diario.
  - Escalonado de unos 50 ms, con un total de 300 ms como máximo.
  - Menos animación cuanto más frecuente es la acción.
  - Fitts (al menos 44 px) y Hick (5 a 7 opciones como máximo).
  - Respetar `prefers-reduced-motion`, sin retrasos artificiales y animando solo `transform` y `opacity`.
- **VIS-01…10, calidad visual:**
  - `tabular-nums` en cifras.
  - Centrado óptico.
  - Radios concéntricos.
  - Bordes semitransparentes.
  - Sombras en capas.
  - `text-wrap: balance` en titulares.
  - Menús anclados a su activador.
  - Indicador de que hay contenido para desplazar.
  - Estado de pulsación visible.
  - Identidad visual aprobada intacta.
- **CAT-01…11, listados y conversión:**
  - Acciones rápidas desde la tarjeta.
  - Solo valoraciones y etiquetas de oferta o popularidad verificables.
  - Variantes y segunda imagen (hover o swipe).
  - Filtros y orden accesibles en móvil.
  - Orden inicial útil.
  - Número de resultados y opción de limpiar.
  - Chips de filtros activos que se quitan uno a uno.
  - Precio anterior y promocional claros (Directiva Ómnibus).
  - Se aplica también a búsquedas y otros listados.
- **LCH-01…10, checklist obligatoria de lanzamiento web:**
  - Search Console.
  - Core Web Vitals (p75: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1).
  - Medición de conversiones.
  - Imágenes AVIF o WebP.
  - Captación de emails con consentimiento.
  - Reseñas auténticas.
  - Mapas de calor solo con consentimiento y enmascarado.
  - A/B solo con tráfico suficiente.
  - FAQs que resuelvan objeciones.
  - Recorrido de conversión verificado en móvil.
- **SEO-01…05, autoridad:**
  - Solo enlaces legítimos: directorios oficiales, asociaciones y ecosistemas de emprendimiento.
  - Un dominio gubernamental no es garantía de nada.
  - Ni spam ni compra de enlaces.
  - Ninguna afirmación SEO sin evidencia.
  - Las solicitudes se preparan como borrador y se envían solo con autorización.
- **Bloquean la entrega:**
  - UX-02, UX-03, UX-07 y UX-09.
  - MOT-12 y LAW-05.
  - CAT-02, CAT-03 y CAT-10.
  - LCH-05 y LCH-07.

  El resto de fallos crea una tarea en Linear con su ID.
