import { extname } from 'node:path';
import { defineConfig } from 'vite';
import { edition } from '../../scripts/offline-table/edition.mjs';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};
export default defineConfig(async ({ mode }) => {
  let files = await edition();
  return {
    publicDir: false,
    optimizeDeps: { noDiscovery: true },
    server: {
      host: '127.0.0.1',
      port: mode === 'lighthouse' ? Number(process.env.LTW_LIGHTHOUSE_PORT ?? 4326) : 5173,
      strictPort: true,
      hmr: false,
    },
    build: {
      outDir: 'build',
      emptyOutDir: true,
      reportCompressedSize: false,
      rolldownOptions: {
        input: 'virtual:offline-table',
        output: { entryFileNames: 'offline-entry.js' },
      },
    },
    plugins: [
      {
        name: 'ltw:offline-table',
        // Serve the same portable files as the build, including the three HTML
        // documents verbatim. No injected live-reload client or API endpoints.
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            const name = (req.url ?? '/').split('?')[0].slice(1) || 'index.html';
            if (['index.html', 'player.html', 'tv.html'].includes(name)) {
              try {
                files = await edition();
              } catch (error) {
                next(error);
                return;
              }
            }
            const file = files.get(name);
            if (!file || !['GET', 'HEAD'].includes(req.method)) {
              res.writeHead(404).end();
              return;
            }
            res.writeHead(200, {
              'Content-Type': mime[extname(name)],
              'X-Content-Type-Options': 'nosniff',
            });
            res.end(req.method === 'HEAD' ? undefined : file);
          });
        },
        resolveId(id) {
          if (id === 'virtual:offline-table') return '\0offline-table';
        },
        load(id) {
          if (id === '\0offline-table') return 'export {};';
        },
        generateBundle(_options, bundle) {
          delete bundle['offline-entry.js'];
          for (const [fileName, source] of files)
            this.emitFile({ type: 'asset', fileName, source });
        },
      },
    ],
  };
});
