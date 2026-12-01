import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { APP_NAME } from './src/config';

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Build id: Cloudflare's commit (CF_PAGES_COMMIT_SHA), else the local git commit, else 'local'. Shown in More, so a stale iPhone is easy to spot.
const commit = (process.env.CF_PAGES_COMMIT_SHA ?? (() => { try { return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return 'local'; } })()).trim().slice(0, 7);

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(`${pkg.version} · ${commit}`), __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)) },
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
        background_color: '#edf2e8',
        theme_color: '#134a2b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: false, clientsClaim: false,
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
