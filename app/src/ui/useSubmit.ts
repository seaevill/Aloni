import { useRef, useState } from 'preact/hooks';
import { db } from '../db';
import { recordError } from '../diag/errorlog';

/**
 * One in-flight guard for every save (T3, 2026-11-19: a double tap saved a harvest twice). `submit(fn)` runs `fn` only if no earlier run is still going — the flag is set SYNCHRONOUSLY, before the first
 * await, so two taps in the same moment cannot both pass. The button is `disabled` while `busy`. When `fn` ends (validation failed and the form stays, or an error) the button is free again; after a
 * successful save the form closes and the button is gone.
 *
 * hata-143: with `report` a REFUSED write is caught here instead of ending as an uncaught rejection that the screen never shows: `failed` turns true (the form draws `<SaveFailed>`), the error goes to the
 * local error log, and the entered values stay where they are (the form is still open). It is for the forms that write a legal record; the others keep the old behaviour until they are swept (hata-143b).
 */
/** A refused write goes to the local error log (never thrown again, never shown beyond the screen's own message). */
export function logRefused(e: unknown): void {
  void recordError(db, { kind: 'rejection', message: e instanceof Error ? e.message : String(e), stack: e instanceof Error ? e.stack ?? '' : '' }, new Date().toISOString()).catch(() => undefined);
}

export function useSubmit(report = false): { busy: boolean; failed: boolean; submit: (fn: () => Promise<unknown> | unknown) => Promise<void> } {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const submit = async (fn: () => Promise<unknown> | unknown): Promise<void> => {
    if (running.current) return;
    running.current = true; setBusy(true); if (report) setFailed(false);
    try { await fn(); } catch (e) {
      if (!report) throw e;
      setFailed(true);
      logRefused(e);
    } finally { running.current = false; setBusy(false); }
  };
  return { busy, failed, submit };
}
