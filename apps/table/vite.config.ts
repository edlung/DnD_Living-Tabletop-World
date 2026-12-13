import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite';

import { cssFloor, twinsOfFolder } from '../../scripts/table-floor/css-floor.ts';
import { offlineWorker } from '../../scripts/table-packs/offline-worker.ts';

/**
 * The local client (offline Stage 1210): a static page that needs no server and no network. The
 * starter book's pack is served from `public/packs/` (made by `scripts/table-packs/build.ts`);
 * other books come from `.ltwbook` files the DM adds and stay in the browser on the device.
 * Fonts are inlined so nothing is asked of a font host; the service worker (`scripts/table-packs/offline-worker.ts`) keeps
 * the app and the starter book for the next open without a network.
 */
const here = fileURLToPath(new URL('.', import.meta.url));
const repository = fileURLToPath(new URL('../../', import.meta.url));
const relay = process.env['LTW_RELAY_URL'] ?? 'http://127.0.0.1:4621';

export default defineConfig({
  root: here,
  base: './',
  define: { __LTW_SITE__: JSON.stringify(process.env['LTW_TABLE_SITE'] === '1') },
  plugins: [offlineWorker()],
  resolve: { conditions: ['@ltw/source'] },
  // The floor under the styles (offline Stage 1620, ADR 0100): what a player's old phone and a TV's
  // own browser read in place of `color-mix()`, container units and `dvh`. `--accent` is set by the
  // page (`data.ts` `dress`), which sets its twin too.
  css: {
    postcss: {
      plugins: [cssFloor({ twins: twinsOfFolder(`${here}src/styles`, ['accent']) })],
    },
  },
  // The relay (ADR 0077) beside the page, as the site's proxy routes it: `pnpm --filter @ltw/relay
  // start` on 4621 for local play and the journeys.
  server: { fs: { allow: [repository] }, proxy: { '/relay': relay } },
  preview: { proxy: { '/relay': relay } },
  build: {
    // The oldest browsers a card and the TV open in: iOS 15.4 and the Chromium 94 of 2023's TVs.
    target: ['chrome94', 'safari15.4'],
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1400,
    assetsInlineLimit: (file) => (/\.woff2$/.test(file) ? true : undefined),
  },
});
