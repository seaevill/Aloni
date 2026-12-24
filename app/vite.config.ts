import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { APP_NAME } from './src/config';

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inputsHash, lastInputDate } from './build-id';

// dt-9 (84): the page colour is read from the tokens, so the install splash (background_color) and the status bar (theme_color) cannot drift from it
const PAGE_COLOUR = /--c-bg:\s*(#[0-9a-fA-F]{6})/.exec(readFileSync(new URL('./src/ui/tokens.css', import.meta.url), 'utf8'))![1].toLowerCase();
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Build id (shown in Άλλα): a hash of the build INPUTS, never the git commit (hata-92: a docs-only merge must not change the entry chunk, the precache manifest or the service worker). See build-id.ts.
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const buildId = inputsHash(repoRoot);

// hata-97 (2026-12-02): every built file name ends in this suffix. It renamed EVERY /assets/ file once: phones stuck on the logo hold an index.html stored under a
// script's name, in the browser cache (kept for a year) and in the service worker's precache (re-used by every later version while the name stays the same, hata-91).
// A new name is fetched fresh. Never remove or revert it (the old names would meet those stored answers again); change it only to rename everything once more.
const ASSET_SUFFIX = 'r1';

// bakim-ilkyuk (2026-12-24): `import Dexie from 'dexie'` resolves to the same package version's «modern» (ES2020+) build, about 1.6 kB gzip smaller in the first load than the
// default UMD build. Exact match only, so `dexie/...` subpaths are untouched; the unit tests run on the same file. If a Dexie upgrade moves it, the build fails.
const DEXIE_MODERN = fileURLToPath(new URL('../node_modules/dexie/dist/modern/dexie.min.mjs', import.meta.url));

export default defineConfig({
  resolve: { alias: [{ find: /^dexie$/, replacement: DEXIE_MODERN }] },
  build: { rollupOptions: { output: { entryFileNames: `assets/[name]-[hash]-${ASSET_SUFFIX}.js`, chunkFileNames: `assets/[name]-[hash]-${ASSET_SUFFIX}.js`, assetFileNames: `assets/[name]-[hash]-${ASSET_SUFFIX}[extname]` } } },
  define: { __APP_VERSION__: JSON.stringify(`${pkg.version} · ${buildId}`), __BUILD_DATE__: JSON.stringify(lastInputDate(repoRoot)) },
  plugins: [
    preact(),
    { name: 'app-name', transformIndexHtml: (html: string) => html.replaceAll('%APP_NAME%', APP_NAME) },
    VitePWA({
      registerType: 'prompt',          // a new version waits until the user (or a safe moment) applies it: see src/pwa/update.ts
      manifest: {
        name: APP_NAME,
        short_name: APP_NAME,
        description: 'Field management for a Greek leafy-greens farm',
        lang: 'el',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: PAGE_COLOUR,
        theme_color: PAGE_COLOUR,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: false, clientsClaim: false, importScripts: ['sw-heal.js'],      // sw-heal.js (hata-97): skips the waiting step ONLY when the previous version provably cannot start
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest,woff2}'], navigateFallback: '/index.html',
        // the Hindi font (121 kB) is for worker phones only: it is not part of the first install (that made every owner phone download it); it is cached the first time it is used and then works offline
        globIgnores: ['**/noto-sans-devanagari-*.woff2'],
        // the base map: the tiles and style the owner has SEEN stay available offline (cache first, at most 400 entries, 30 days); nothing is fetched unless the map is opened
        runtimeCaching: [{ urlPattern: ({ url }) => /\/noto-sans-devanagari-[^/]*\.woff2$/.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'font-hindi', expiration: { maxEntries: 2, maxAgeSeconds: 365 * 86400 }, cacheableResponse: { statuses: [0, 200] } } }, { urlPattern: ({ url }) => url.hostname === 'tiles.openfreemap.org', handler: 'CacheFirst', options: { cacheName: 'map-tiles', expiration: { maxEntries: 400, maxAgeSeconds: 30 * 86400 }, cacheableResponse: { statuses: [0, 200] } } }],
      },
    }),
  ],
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'], setupFiles: ['tests/helpers/setup-lang.ts'] },
});
