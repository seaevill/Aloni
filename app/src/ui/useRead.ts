import { useEffect, useState } from 'preact/hooks';

/**
 * hata-149: a stored value that is read ONCE for a form. A refused read is not «nothing stored»: until the read has succeeded the form must not offer Save (the default on screen would overwrite what the person set earlier),
 * and after a refusal it says so (the existing error band) and offers a retry. `load` sets the screen's own state; it runs again when `deps` change and when `retry` is called. A later successful read clears `failed`.
 * A read that never ends (the phone's database held by another tab) is not left as a blank screen: after `READ_CAP_MS` it counts as failed (the same band and retry, still no field and no Save); if it ends after all, the screen shows what it read.
 * Measured (hata-149 part 3): a normal read takes 1-57 ms, 11-423 ms with the CPU slowed 6x; the cap is more than ten times that.
 */
export const READ_CAP_MS = 5000;
export function useRead(load: () => Promise<unknown>, deps: readonly unknown[]): { loaded: boolean; failed: boolean; retry: () => void } {
  const [st, setSt] = useState<'loading' | 'ok' | 'failed'>('loading');
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    const cap = setTimeout(() => { if (live) setSt((s) => (s === 'loading' ? 'failed' : s)); }, READ_CAP_MS);
    load().then(() => { clearTimeout(cap); if (live) setSt('ok'); }, () => { clearTimeout(cap); if (live) setSt('failed'); });
    return () => { live = false; clearTimeout(cap); };
  }, [...deps, n]);
  return { loaded: st === 'ok', failed: st === 'failed', retry: () => { setSt('loading'); setN(n + 1); } };
}
