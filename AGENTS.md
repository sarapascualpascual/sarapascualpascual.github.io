# Instrucciones para agentes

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
