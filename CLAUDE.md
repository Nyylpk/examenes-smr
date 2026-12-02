# Exámenes SMR — instrucciones para Claude

Web de exámenes tipo test de 1.º de SMR de Nyyl. Astro 7 + React 19 + TypeScript 7, publicada en Cloudflare Pages (proyecto `test-smr`, https://test-smr.pages.dev).

- Habla con Nyyl en español de España y explica el porqué de los cambios: está aprendiendo.
- Edita los archivos existentes cambio a cambio (nada de scripts que reescriban archivos).

## Comandos

- `npm run dev`: servidor local en http://localhost:4321.
- `npm run build`: `tsc --noEmit` + `astro build`. Si hay una errata en un banco de preguntas, falla aquí.
- `npm run deploy`: compila y publica con Wrangler (necesita `npx wrangler login` en ese equipo).

## Bancos de preguntas (`src/data`)

- Un archivo por unidad o tema, con nombre `<asignatura>-<unidad>.ts` (por ejemplo `redes-ut2.ts`, `ipe-t3.ts`).
- Cada archivo hace `export default parte({ id, unidades, temas, preguntas })`. Solo el primer archivo de cada asignatura lleva `nombre` (y `evaluaciones` si se agrupa por trimestres).
- Hay que importarlo en `src/lib/banco.ts` y añadirlo a la lista `partes`, en su orden.
- Pregunta: `{ t: 'idTema', q: 'enunciado', o: [correcta, distractor, distractor, distractor], e: 'explicación' }`. La correcta va siempre primera: la app baraja las opciones. Siempre 4 opciones distintas y con explicación.
- Los ids de tema deben ser únicos dentro de la asignatura: usa un prefijo propio por unidad (`r`, `o`, `s`, `v`, `i`, `m3-`, `a`, `b`, `c`, `d`…).
- Las preguntas salen de los apuntes que pase Nyyl; las explicaciones citan lo que dicen los apuntes.
- La respuesta correcta no debe delatarse por ser la opción más larga: en los bancos actuales lo es en un 15-20 % de las preguntas y nunca por 5 caracteres o más. Comprueba esto antes de dar un banco por terminado.
- No cambies el texto de `q` ni de `o[0]` de preguntas que ya existen sin motivo: el identificador de cada pregunta sale de ellos y con él se guardan los fallos de cada usuario.

## Asignaturas nuevas

Además de sus archivos en `src/data`, una asignatura nueva necesita en `src/styles/estilos.css`:

- su pareja de colores en `:root[data-asig="<id>"]` (versión clara `-c` y oscura `-o`);
- su color e icono en `.asignatura[data-asig="<id>"]` (el icono es un SVG en una variable `--i-<id>`).
