// Injected at build time from app/package.json (vite.config.ts `define`). Kept out of config.ts
// because vite.config.ts imports config.ts before `define` exists.
export const APP_VERSION: string = __APP_VERSION__;
/** UTC day of the last commit that changed the app (YYYY-MM-DD), or '' when git history is not available (shallow clone). It does NOT change on a docs-only merge (hata-92). */
export const BUILD_DATE: string = __BUILD_DATE__;
/** The 7-character content hash of the build inputs (same value as the end of APP_VERSION): what tells two builds apart when there is no date. */
export const BUILD_ID: string = APP_VERSION.split(' · ').pop() ?? '';
