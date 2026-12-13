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

/** bakim-1213: the scroll offset the boxes were MEASURED at. getBoundingClientRect is relative to the viewport, so the page's own top edge sits at -offset. WebKit can report the new scrollY while the boxes still sit where they were (the lag described above): a placement read in that moment is for the page one step back, and stamped with the new scrollY it hid the fault from the test (the «＋» left on «Δείτε γιατί», hata-157-fab-touch, main red 2026-12-11 and 2026-12-12). `check` therefore writes nothing while the two disagree and measures again on the next frame, at most LAG_FRAMES times (about 1.5 s), then goes on with what it has. */
const LAG_FRAMES = 90;
const measuredAt = () => -document.documentElement.getBoundingClientRect().top;

/** hata-157: the page's own links (a text link, or a link-style button: .btn.quiet, underlined brand text, e.g. «Δείτε γιατί» of the urgent line). They are not marked data-fab-yield one by one: the «＋» keeps clear of every one that is on Σήμερα itself (not inside an open sheet). The REI lines (rei-line) and the urgent line keep their own «＋» column free (REI: tokens.css, padding-inline-end; urgent: its text stays left of the link), so the hop off a link never lands on their text (hata-157, guard). The bigger rows and cards (cut rows, plantings, counts) are not links: a finger has the rest of the row beside the «＋». */
const LINKS = 'section.today a[href], section.today .btn.quiet';
const yielding = (): Element[] => [...document.querySelectorAll(`[data-fab-yield], ${LINKS}`)].filter((e) => e.closest('.ds-sheet-layer') === null);

/** The boxes the «＋» must keep clear of for one marked element: its own box, or, for data-fab-yield="text" (a long sentence in a full-width row, hata-43), only the lines of text actually drawn: the plus then hops past the line it is on, not past the whole stack of buttons around it. */
const yieldBoxes = (e: Element): { left: number; right: number; top: number; bottom: number }[] => {
  if (e.getAttribute('data-fab-yield') !== 'text') return [e.getBoundingClientRect()];
  const out: DOMRect[] = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent?.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of Array.from(rg.getClientRects())) if (r.width > 0) out.push(r); }
  return out.length ? out : [e.getBoundingClientRect()];
};

/** hata-158: the «＋» also hops off the safety marks on the normal hop, not only in the no-free-spot fallback. Of each element marked data-fab-keep (REI, urgent, held count, cut chips, wait rings, source / late texts) it keeps clear of what is DRAWN: its lines of text (the box has empty ends, as in hata-43) and its badge / chip / ring boxes; an element with neither (an icon) counts by its box. Same words as the guard test (hata-158-fab-keep-walk.spec.ts). */
const KEEP_MARKS = '.badge, .chip, .ds-chip, .ds-ring';
const keepBoxes = (e: Element): DOMRect[] => {
  const out: DOMRect[] = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent?.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of Array.from(rg.getClientRects())) out.push(r); }
  for (const m of [...(e.matches(KEEP_MARKS) ? [e] : []), ...e.querySelectorAll(KEEP_MARKS)]) out.push(m.getBoundingClientRect());
  const shown = out.filter((r) => r.width > 0 && r.height > 0);
  return shown.length ? shown : [e.getBoundingClientRect()];
};
/** Not drawn: inside a closed <details> (outside its <summary>), where the text still has boxes but nothing is painted. */
const folded = (e: Element): boolean => { for (let d = e.closest('details'); d; d = d.parentElement?.closest('details') ?? null) if (!d.open && !(e.closest('summary') !== null && e.closest('summary')?.parentElement === d)) return true; return false; };
const keeping = (): Element[] => [...document.querySelectorAll('[data-fab-keep]')].filter((e) => e.closest('.ds-sheet-layer') === null && !folded(e));

/** How far (px, up is negative) the «＋» must move so it meets none of `rects`: 0 when it is already clear; the nearest free spot that stays on screen and above the tab bar; 0 again if there is none. `a` is the «＋» where CSS puts it (before any shift). */
export function fabShift(a: { left: number; right: number; top: number; bottom: number }, rects: { left: number; right: number; top: number; bottom: number }[], tabTop: number): number | undefined {
  if (!rects.some((r) => hits(a, r, 0))) return undefined;
  const limit = tabTop - GAP;
  const free = rects.flatMap((r) => [r.top - GAP - a.bottom, r.bottom + GAP - a.top])
    .filter((d) => a.top + d >= GAP && a.bottom + d <= limit && !rects.some((o) => hits(a, o, d)))
    .sort((x, y) => Math.abs(x) - Math.abs(y));
  return free[0];
}

const area = (a: { left: number; right: number; top: number; bottom: number }, r: { left: number; right: number; top: number; bottom: number }, d: number) => Math.max(0, Math.min(a.right, r.right) - Math.max(a.left, r.left)) * Math.max(0, Math.min(a.bottom + d, r.bottom) - Math.max(a.top + d, r.top));

/** hata-103: where the «＋» goes when fabShift found no free spot. It never hides (it is the owner's only way to Παρατήρηση): of the places that stay on screen above the tab bar (where CSS puts it, the screen edges, and every edge of a box, with the margin or flush) it takes the one that covers the least safety text (the cut chips, data-fab-keep="chip", count after every other mark), then the least of the page's buttons, then the one with a margin, then the shortest move. `keep` is every element marked data-fab-keep: the REI lines, the urgent line, the «held / unknown» count, the wait rings, the late and source texts, the cut chips. Anything that states a REI / PHI / wait / «άγνωστο» / blocked / unsigned state must carry that mark (app/tests/e2e/fab-keep-guard.spec.ts fails when one does not). The mark is a promise to minimise, not to avoid: when no spot clears every marked box the plus still takes the smallest overlap, and the page scrolls under it. */
export function fabFallback(a: { left: number; right: number; top: number; bottom: number }, rects: { left: number; right: number; top: number; bottom: number }[], keep: { left: number; right: number; top: number; bottom: number; soft?: boolean }[], tabTop: number, drawn: { left: number; right: number; top: number; bottom: number; soft?: boolean }[] = []): number | undefined {
  const limit = tabTop - GAP; const all = [...rects, ...keep, ...drawn];
  const covered = (list: typeof rects, d: number): number => { let n = 0; for (const r of list) n += area(a, r, d); return n; };
  const strong = keep.filter((r) => r.soft !== true); const soft = keep.filter((r) => r.soft === true);   // soft = the cut chips (data-fab-keep="chip"): covered only when no spot clears every other marked box
  const dStrong = drawn.filter((r) => r.soft !== true); const dSoft = drawn.filter((r) => r.soft === true);   // hata-158: what is actually DRAWN of the marked elements (text lines, badges, chips, rings): a spot that clears every marked box comes first (as before); when none does, one that covers none of what is drawn comes before one that merely covers less of the empty ends of a box
  const cost = (d: number) => ({ z: covered(strong, d) > 0 ? 1 : 0, f: covered(dStrong, d) > 0 ? 1 : 0, g: covered(dSoft, d) > 0 ? 1 : 0, k: covered(strong, d), s: covered(soft, d), p: covered(rects, d), m: Math.abs(d) });
  const to = (r: { left: number; right: number; top: number; bottom: number }) => [{ d: r.top - GAP - a.bottom, tight: false }, { d: r.bottom + GAP - a.top, tight: false }, { d: r.top - a.bottom, tight: true }, { d: r.bottom - a.top, tight: true }];   // beside a box with the usual margin, or flush with it (a gap exactly as tall as the plus, as between the stacked chips at 320 px)
  const best = [{ d: 0, tight: false }, { d: GAP - a.top, tight: false }, { d: limit - a.bottom, tight: false }, ...all.flatMap(to)]
    .filter((x) => a.top + x.d >= GAP && a.bottom + x.d <= limit)
    .map((x) => ({ d: x.d, tight: x.tight, c: cost(x.d) }))
    .sort((x, y) => (x.c.z !== y.c.z ? x.c.z - y.c.z : x.c.f !== y.c.f ? x.c.f - y.c.f : x.c.g !== y.c.g ? x.c.g - y.c.g : x.c.k !== y.c.k ? x.c.k - y.c.k : x.c.s !== y.c.s ? x.c.s - y.c.s : x.c.p !== y.c.p ? x.c.p - y.c.p : x.tight !== y.tight ? Number(x.tight) - Number(y.tight) : x.c.m - y.c.m))[0];
  return best?.d;   // none on screen (the screen is shorter than the «＋»): it stays where CSS puts it
}

/** Whether the short add list is open. Shared so that another layout of Σήμερα (the ?today=b preview) opens the SAME list directly, without a parallel add flow; the «＋» below stays the one place that draws it. */
export const quickAddOpen = signal(false);

/** rk-1 (b): the «＋» lives in the sticky title bar of Σήμερα (the bar's `aside`), not floating over the page: it never covers a row, a button or a safety line, and it is one tap away at every scroll position. It only opens the list (the signal below); the list is drawn by `QuickAdd`, in the page, because a sheet inside the blurred bar would be fixed to the bar, not to the screen. */
export function QuickAddButton() {
  const open = quickAddOpen.value;
  return <button type="button" class="quick-btn" data-testid="quick-open" aria-label={t('ui.quick.open')} aria-haspopup="dialog" aria-expanded={open} onClick={() => { quickAddOpen.value = true; }}><Icon name="plus" /></button>;
}

/** The short list of the four things the owner adds most; each row is a 56 px target. */
export function QuickAdd({ onSpray, onHarvest, onObserve, onJob }: { onSpray: () => void; onHarvest: () => void; onObserve: () => void; onJob: () => void }) {
  const open = quickAddOpen.value; const setOpen = (v: boolean): void => { quickAddOpen.value = v; };
  useEffect(() => { quickAddOpen.value = false; return () => { quickAddOpen.value = false; }; }, []);   // a request made while no list was drawn never pops up later
  const go = (f: () => void) => () => { setOpen(false); f(); };
  if (!open) return null;
  return (
    <DetailSheet heading={t('ui.quick.title')} onClose={() => setOpen(false)} testid="quick-menu" history={false}>
      <ListRow testid="quick-spray" icon={<IconTile name="sprayer" />} heading={t('ui.quick.spray')} onClick={go(onSpray)} />
      <ListRow testid="quick-harvest" icon={<IconTile name="crate" />} heading={t('ui.quick.harvest')} onClick={go(onHarvest)} />
      <ListRow testid="quick-observe" icon={<IconTile name="camera" />} heading={t('ui.quick.observe')} onClick={go(onObserve)} />
      <ListRow testid="quick-job" icon={<IconTile name="calendar" />} heading={t('ui.quick.job')} onClick={go(onJob)} />
    </DetailSheet>
  );
}

/** The floating «＋» of before rk-1 b. Not drawn any more; the next PR deletes it with the helpers above. One round «＋» on Σήμερα in the thumb zone (bottom right, above the tab bar, 56 px): one press opens a short list of the four things the owner adds most; each row is a 56 px target. */
export function QuickAddFloating({ onSpray, onHarvest, onObserve, onJob }: { onSpray: () => void; onHarvest: () => void; onObserve: () => void; onJob: () => void }) {
  const open = quickAddOpen.value; const setOpen = (v: boolean): void => { quickAddOpen.value = v; };
  useEffect(() => { quickAddOpen.value = false; return () => { quickAddOpen.value = false; }; }, []);   // a request made while no «＋» was drawn never pops up later
  const fab = useRef<HTMLButtonElement>(null);
  // While the page's own spray / harvest / job buttons (marked data-fab-yield) pass under the «＋», it hops just above or below them (the nearest spot that is free and above the tab bar), so it never covers their label. Nothing is removed.
  useEffect(() => {
    let queued = false; let gone = false; let lag = 0;
    const check = () => {
      queued = false;
      const f = fab.current; const nav = document.querySelector('nav.tabs'); if (gone || !f || !nav) return;
      if (Math.abs(measuredAt() - scrollY) > 1 && lag++ < LAG_FRAMES) { soon(); return; }   // bakim-1213: the boxes lag behind scrollY: do not place (or stamp) from them, look again next frame
      lag = 0;
      f.style.removeProperty('--fab-dy');   // measure where CSS puts it, then hop
      const own = f.getBoundingClientRect(); const rects = yielding().flatMap(yieldBoxes).map((r) => ({ left: r.left, right: r.right, top: r.top - PAD, bottom: r.bottom + PAD }));      // a little room: WebKit lets a wrapped line run past its button
      const tabTop = nav.getBoundingClientRect().top;
      const drawn = keeping().flatMap((e) => keepBoxes(e).filter((r) => r.width > 0 && r.height > 0).map((r) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, soft: e.getAttribute('data-fab-keep') === 'chip' })));   // hata-158: what is drawn of each marked element, no PAD (stacked chips leave a gap as tall as the plus)
      const dy = fabShift(own, [...rects, ...drawn], tabTop);   // the normal hop keeps clear of the drawn marks too, not only of the page's buttons
      const over = dy === undefined && [...rects, ...drawn].some((r) => hits(own, r, 0));   // hata-103: no free spot. The «＋» stays (never hidden) and sits over the page where it covers the least
      const keep = over ? [...document.querySelectorAll('[data-fab-keep]')].map((e) => ({ r: e.getBoundingClientRect(), soft: e.getAttribute('data-fab-keep') === 'chip' })).filter((x) => x.r.width > 0 && x.r.height > 0).map((x) => ({ left: x.r.left, right: x.r.right, top: x.r.top, bottom: x.r.bottom, soft: x.soft })) : [];   // the marked boxes as they are (no PAD: stacked chips leave a gap exactly as tall as the plus)
      const to = over ? fabFallback(own, rects, keep, tabTop, drawn) : dy;
      if (to !== undefined && to !== 0) f.style.setProperty('--fab-dy', to + 'px');
      f.toggleAttribute('data-fab-over', over);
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
