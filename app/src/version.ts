// Injected at build time from app/package.json (vite.config.ts `define`). Kept out of config.ts
// because vite.config.ts imports config.ts before `define` exists.
export const APP_VERSION: string = __APP_VERSION__;
/** The day this build was made (YYYY-MM-DD, UTC): what More shows instead of «0.0.0 · local». The full id stays in the error report and the backup. */
export const BUILD_DATE: string = __BUILD_DATE__;
