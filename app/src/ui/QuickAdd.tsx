import { signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { t } from '../i18n';
import { DetailSheet } from './ds/DetailSheet';
import { ListRow, IconTile } from './ds/Surfaces';
import { Icon } from './icons/Icon';

const GAP = 8;
const PAD = 6;
const hits = (a: { left: number; right: number; top: number; bottom: number }, r: { left: number; right: number; top: number; bottom: number }, d: number) => r.left < a.right && a.left < r.right && r.top < a.bottom + d && a.top + d < r.bottom;

/** What the page looked like when the «＋» was last placed (scroll position and page height), written on the button as data-fab-for. A test can tell «placed for the page as it is now» from «still waiting for the scroll event» (in CI WebKit the plus was seen not placed after the scroll and placed 300 ms later; the cause was not isolated, the page height changing during the walk may also play a part); at rest the two always agree. */
const placedFor = () => `${scrollY}:${document.documentElement.scrollHeight}`;

/** The boxes the «＋» must keep clear of for one marked element: its own box, or, for data-fab-yield="text" (a long sentence in a full-width row, hata-43), only the lines of text actually drawn: the plus then hops past the line it is on, not past the whole stack of buttons around it. */
const yieldBoxes = (e: Element): { left: number; right: number; top: number; bottom: number }[] => {
  if (e.getAttribute('data-fab-yield') !== 'text') return [e.getBoundingClientRect()];
  const out: DOMRect[] = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent?.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of Array.from(rg.getClientRects())) if (r.width > 0) out.push(r); }
  return out.length ? out : [e.getBoundingClientRect()];
};

/** How far (px, up is negative) the «＋» must move so it meets none of `rects`: 0 when it is already clear; the nearest free spot that stays on screen and above the tab bar; 0 again if there is none. `a` is the «＋» where CSS puts it (before any shift). */
export function fabShift(a: { left: number; right: number; top: number; bottom: number }, rects: { left: number; right: number; top: number; bottom: number }[], tabTop: number): number | undefined {
  if (!rects.some((r) => hits(a, r, 0))) return undefined;
  const limit = tabTop - GAP;
  const free = rects.flatMap((r) => [r.top - GAP - a.bottom, r.bottom + GAP - a.top])
    .filter((d) => a.top + d >= GAP && a.bottom + d <= limit && !rects.some((o) => hits(a, o, d)))
    .sort((x, y) => Math.abs(x) - Math.abs(y));
  return free[0];
}

/** Whether the short add list is open. Shared so that another layout of Σήμερα (the ?today=b preview) opens the SAME list directly, without a parallel add flow; the «＋» below stays the one place that draws it. */
export const quickAddOpen = signal(false);

/** One round «＋» on Σήμερα in the thumb zone (bottom right, above the tab bar, 56 px): one press opens a short list of the four things the owner adds most; each row is a 56 px target. */
export function QuickAdd({ onSpray, onHarvest, onObserve, onJob }: { onSpray: () => void; onHarvest: () => void; onObserve: () => void; onJob: () => void }) {
  const open = quickAddOpen.value; const setOpen = (v: boolean): void => { quickAddOpen.value = v; };
  useEffect(() => { quickAddOpen.value = false; return () => { quickAddOpen.value = false; }; }, []);   // a request made while no «＋» was drawn never pops up later
  const fab = useRef<HTMLButtonElement>(null);
  // While the page's own spray / harvest / job buttons (marked data-fab-yield) pass under the «＋», it hops just above or below them (the nearest spot that is free and above the tab bar), so it never covers their label. Nothing is removed.
  useEffect(() => {
    let queued = false; let gone = false;
    const check = () => {
      queued = false;
      const f = fab.current; const nav = document.querySelector('nav.tabs'); if (gone || !f || !nav) return;
      f.style.removeProperty('--fab-dy');   // measure where CSS puts it, then hop
      const own = f.getBoundingClientRect(); const rects = [...document.querySelectorAll('[data-fab-yield]')].flatMap(yieldBoxes).map((r) => ({ left: r.left, right: r.right, top: r.top - PAD, bottom: r.bottom + PAD }));      // a little room: WebKit lets a wrapped line run past its button
      const dy = fabShift(own, rects, nav.getBoundingClientRect().top);
      if (dy !== undefined) f.style.setProperty('--fab-dy', dy + 'px');
      f.classList.remove('quick-fab-away');
      f.classList.toggle('quick-fab-away', rects.some((r) => hits(f.getBoundingClientRect(), r, 0)));      // still on one of those buttons after the hop (no free spot): the «＋» steps out of the way until the page moves on
      f.dataset.fabFor = placedFor();
    };
    const soon = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    const onScroll = () => { check(); soon(); };   // dv-38a: the hop is recomputed AT the scroll event (a page that scrolls again before the next frame no longer keeps the «＋» where the page WAS: WebKit left it 1-3 steps behind), then once more after the frame
    soon();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', soon);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(soon) : null;
    ro?.observe(document.body);
    return () => { gone = true; window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', soon); ro?.disconnect(); };
  }, []);
  const go = (f: () => void) => () => { setOpen(false); f(); };
  return (
    <>
      <button type="button" ref={fab} class="quick-fab" data-testid="quick-open" aria-label={t('ui.quick.open')} onClick={() => setOpen(true)}><Icon name="plus" /></button>
      {open && (
        <DetailSheet heading={t('ui.quick.title')} onClose={() => setOpen(false)} testid="quick-menu" history={false}>
          <ListRow testid="quick-spray" icon={<IconTile name="sprayer" />} heading={t('ui.quick.spray')} onClick={go(onSpray)} />
          <ListRow testid="quick-harvest" icon={<IconTile name="crate" />} heading={t('ui.quick.harvest')} onClick={go(onHarvest)} />
          <ListRow testid="quick-observe" icon={<IconTile name="camera" />} heading={t('ui.quick.observe')} onClick={go(onObserve)} />
          <ListRow testid="quick-job" icon={<IconTile name="calendar" />} heading={t('ui.quick.job')} onClick={go(onJob)} />
        </DetailSheet>
      )}
    </>
  );
}
