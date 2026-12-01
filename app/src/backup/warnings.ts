// When to warn (pure, tested). «Μόνο σε αυτό το τηλέφωνο»: until the server exists, the phone holds the only copy.
export const STALE_DAYS = 7;

/** true when there is something to lose and the last backup is missing or older than 7 days. */
export function backupStale(lastIso: string | undefined, nowMs: number, hasData: boolean): boolean {
  if (!hasData) return false;
  if (!lastIso) return true; // never
  const last = Date.parse(lastIso);
  return Number.isNaN(last) || nowMs - last > STALE_DAYS * 86_400_000; // an unreadable date counts as stale
}

/** iOS may delete the data of a site that is not on the Home Screen, and of storage the browser did not make persistent. */
export function storageWarnings(env: { standalone: boolean; ios: boolean; persisted: boolean | undefined }): Array<'warn.homescreen' | 'warn.persist'> {
  const out: Array<'warn.homescreen' | 'warn.persist'> = [];
  if (env.ios && !env.standalone) out.push('warn.homescreen');
  if (env.persisted === false) out.push('warn.persist');
  return out;
}

/** iPhone, iPod and iPad; a modern iPad says «Macintosh» but has a touch screen. */
export function isIos(ua: string, touchPoints: number): boolean {
  return /iPad|iPhone|iPod/.test(ua) || (/Mac/.test(ua) && touchPoints > 1);
}

/** The backup-age row on Σήμερα: real farm only (never the Demo), and only when there is something to lose. */
export function backupRowShown(a: { demo: boolean; hasRecords: boolean; pending: number; last: string | undefined; now: number }): boolean {
  return !a.demo && backupStale(a.last, a.now, a.hasRecords || a.pending > 0);
}

/** The one quiet line on Σήμερα (hata-72): the same storage warnings as the backup page, real farm only, and only when there is something to lose. */
export function storageLineShown(a: { demo: boolean; hasRecords: boolean; pending: number; warnings: readonly string[] }): boolean {
  return !a.demo && (a.hasRecords || a.pending > 0) && a.warnings.length > 0;
}
