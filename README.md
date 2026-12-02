# Exámenes SMR

Web de exámenes tipo test para preparar las asignaturas de 1.º de SMR: Redes Locales, Sistemas Operativos Monopuesto, Montaje y Mantenimiento de Equipos e Itinerario Personal para la Empleabilidad I.

Publicada en **https://nyylpk.github.io/examenes-smr/** (y también en https://test-smr.pages.dev).

Hecha con [Astro](https://astro.build), [React](https://react.dev) y TypeScript.

## Publicar

Cada vez que se sube un cambio a la rama `main` de GitHub, la web se compila y se publica sola en GitHub Pages (en unos dos minutos). Se puede ver el progreso en la pestaña **Actions** del repositorio. Si algo falla al compilar (por ejemplo, una errata en las preguntas), no se publica y la web sigue con la versión anterior.

## Ponerla en marcha en otro ordenador

Hace falta [Node.js](https://nodejs.org) (versión 22 o superior).

```bash
npm install          # instala las dependencias (solo la primera vez)
npm run dev          # abre la web en http://localhost:4321 y se actualiza sola al guardar
npm run build        # comprueba los tipos y las preguntas, y compila en dist/
npm run deploy       # compila y publica también en Cloudflare Pages (opcional)
```

Para publicar en GitHub Pages basta con subir los cambios (`git push`). Para `npm run deploy` hay que iniciar sesión en Cloudflare una vez con `npx wrangler login`.

## Cómo está organizada

```
src/
├── data/         preguntas: un archivo por unidad o tema
├── lib/          lógica en TypeScript (tipos, banco, examen, almacenamiento, validación)
├── components/   pantallas en React (App, Inicio, Examen, Resultado) y cabecera y pie en Astro
├── layouts/      plantilla de la página
├── pages/        la página principal
└── styles/       el diseño (colores de cada asignatura incluidos)
```

## Añadir preguntas

Cada archivo de `src/data` exporta un trozo de asignatura con `parte({...})`. TypeScript comprueba que cada pregunta apunte a un tema que existe, y al compilar se validan las preguntas repetidas y las opciones duplicadas. Los detalles están en `CLAUDE.md`.
