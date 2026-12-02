/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;

interface Window { __aloniBootFail?: () => void }      // set by public/boot-watchdog.js
