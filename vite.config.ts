import { defineConfig } from 'vite';
import { cpSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { htmlBitacora } from './src/contenido/bitacora';

export default defineConfig(({ mode }) => ({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  server: { port: 5178, hmr: mode === 'quieto' ? false : undefined },   // --mode quieto: sin recarga automática
  plugins: [{
    name: 'archipielago',
    // la bitácora va ya escrita en el HTML: se lee sin JavaScript
    transformIndexHtml: h => h.replace('<!--bitacora-->', htmlBitacora()),
    // solo se publican las fotos que la página usa
    closeBundle() { for (const f of new Set(readFileSync('src/contenido/contenido.ts', 'utf8').match(/fotos\/[\w/]+\.\w+/g))) { mkdirSync(dirname('dist/' + f), { recursive: true }); cpSync(f, 'dist/' + f); } },
  }],
}));
