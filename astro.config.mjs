// Configuración de Astro: la web se compila a archivos estáticos en dist/
// y la parte interactiva (el examen) son componentes de React.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
  // En GitHub Pages la web vive en /examenes-smr/; en Cloudflare, en la raíz.
  // El flujo de GitHub (.github/workflows/pages.yml) pone BASE_PATH=/examenes-smr al compilar.
  base: process.env.BASE_PATH || '/',
  vite: {
    build: {
      // El JavaScript de la app lleva dentro todas las preguntas (~560 kB, ~140 kB comprimido).
      // Es lo esperado en esta web, así que el aviso de "archivo grande" salta a partir de 1 MB.
      chunkSizeWarningLimit: 1000,
    },
  },
});
