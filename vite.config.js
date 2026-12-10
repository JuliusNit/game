import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';

// Karten-Editor (tools/karteneditor.html): liest und schreibt docs/karte/layout.json über den Dev-Server
const KARTE = 'docs/karte/layout.json';
const karteSave = () => ({
  name: 'karte-save',
  configureServer(server) {
    server.middlewares.use('/__karte', (req, res) => {
      if (req.method === 'GET') {
        if (!existsSync(KARTE)) { res.statusCode = 404; return res.end(); }
        res.setHeader('content-type', 'application/json'); return res.end(readFileSync(KARTE));
      }
      if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        try {
          const o = JSON.parse(body);
          if (o.format !== 'vdc-karte') throw new Error('format');
          mkdirSync('docs/karte', { recursive: true });
          writeFileSync(KARTE, JSON.stringify(o));
          res.end('ok');
        } catch (e) { res.statusCode = 400; res.end(String(e.message)); }
      });
    });
  },
});

// SINGLE=1 baut eine einzelne HTML-Datei (zum Teilen/Testen ohne Server)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [karteSave(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
  build: { outDir: process.env.SINGLE ? 'dist-single' : 'dist', chunkSizeWarningLimit: 2000 },
  server: { host: true },
}));
