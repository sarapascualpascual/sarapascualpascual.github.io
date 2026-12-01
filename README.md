# sarapascualpascual.github.io
Professional portfolio - Engineering, Technology, Product Management and Entrepreneurship.

## Cómo actualizar el CV

Todo el contenido vive en **`data/cv.json`**: formación, acreditaciones, instituciones, experiencia, competencias, idiomas y proyectos, con textos en inglés y español (`{"en": …, "es": …}`). `index.html` se genera a partir de ese archivo; no se edita a mano.

1. Edita `data/cv.json`. Las fechas van en formato `AAAA-MM`. Un puesto sin `end` es actual y su barra en la cronología llega hasta el mes en curso.
2. Comprueba el resultado en local: `node scripts/build.mjs` y abre `index.html`.
3. Haz commit y push a `main`. La GitHub Action **Generar CV** valida los datos, regenera `index.html` si hace falta y publica la web.

Además, la Action se ejecuta sola el día 1 de cada mes para que las fechas «Present» avancen sin tocar nada.

Se calculan solos: el orden de acreditaciones (de más reciente a más antigua) y de puestos, la lista de instituciones, los contadores, el filtro de categorías, la cronología de la trayectoria, los años del gráfico y los datos estructurados (JSON-LD).

### Casos habituales

- **Nueva acreditación:** añade un objeto a `credentials` con `title`, `institution`, `category`, `date` y, si quieres, `skills` (competencias relacionadas), `publicUrl` (Credly u otra credencial pública) y `featured: true` (para el carrusel). Si la institución es nueva, añádela al final de `institutions` con su logo en `assets/logos/`.
- **Nuevo puesto:** añade un objeto a `roles` y quita `end` del puesto que deja de ser actual (o añádeselo al anterior).
- **Nueva competencia:** añádela a `skills` y a uno de los `skillGroups` (o a `additionalSkills`).
- **Años de experiencia:** `person.yearsOfExperience`; los textos usan `{years}`.

Si algo no cuadra (una competencia o institución que no existe, una fecha mal escrita, un id repetido), `node scripts/build.mjs` se detiene y dice qué corregir.

## Pruebas

`PW=<ruta a node_modules/playwright> node --test tests/ux.test.cjs`
