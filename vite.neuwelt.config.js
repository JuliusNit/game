import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Einzeldatei der Flug-Ansicht der neuen Welt (tools/neuwelt.html) → dist-neuwelt/tools/neuwelt.html
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: 'dist-neuwelt', chunkSizeWarningLimit: 4000, rollupOptions: { input: 'tools/neuwelt.html' } },
});
