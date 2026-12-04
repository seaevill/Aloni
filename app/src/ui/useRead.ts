import { useEffect, useState } from 'preact/hooks';

/**
 * hata-149: a stored value that is read ONCE for a form. A refused read is not «nothing stored»: until the read has succeeded the form must not offer Save (the default on screen would overwrite what the person set earlier),
 * and after a refusal it says so (the existing error band) and offers a retry. `load` sets the screen's own state; it runs again when `deps` change and when `retry` is called. A later successful read clears `failed`.
 */
export function useRead(load: () => Promise<unknown>, deps: readonly unknown[]): { loaded: boolean; failed: boolean; retry: () => void } {
  const [st, setSt] = useState<'loading' | 'ok' | 'failed'>('loading');
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(() => { if (live) setSt('ok'); }, () => { if (live) setSt('failed'); });
    return () => { live = false; };
  }, [...deps, n]);
  return { loaded: st === 'ok', failed: st === 'failed', retry: () => { setSt('loading'); setN(n + 1); } };
}
