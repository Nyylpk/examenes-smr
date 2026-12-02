# Exámenes SMR

Web de exámenes tipo test para preparar las asignaturas de 1.º de SMR: Redes Locales, Sistemas Operativos Monopuesto, Montaje y Mantenimiento de Equipos e Itinerario Personal para la Empleabilidad I.

Publicada en **https://test-smr.pages.dev**.

Hecha con [Astro](https://astro.build), [React](https://react.dev) y TypeScript. Se publica en Cloudflare Pages.

## Ponerla en marcha en otro ordenador

Hace falta [Node.js](https://nodejs.org) (versión 22 o superior).

```bash
npm install          # instala las dependencias (solo la primera vez)
npm run dev          # abre la web en http://localhost:4321 y se actualiza sola al guardar
npm run build        # comprueba los tipos y las preguntas, y compila en dist/
npm run deploy       # compila y publica en Cloudflare Pages
```

Para publicar desde un ordenador nuevo hay que iniciar sesión en Cloudflare una vez con `npx wrangler login`.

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
