import type { Page } from '@playwright/test';

// rk-1 (b): the «＋» of Σήμερα lives in the sticky title bar. These helpers say what the old floating-plus guards (fab-*) meant in the new place:
//   - the plus is IN the bar (not fixed, not floating), on screen, and the topmost thing at its own centre (reachable by one tap);
//   - nothing covers a button, a link or a drawn line of safety text that is on screen below the bar (what covered them before was the plus; now nothing may).
/** Where the plus is and whether a finger would hit it. */
export const plusState = (page: Page) => page.evaluate(() => {
  const p = document.querySelector('[data-testid=quick-open]') as HTMLElement | null;
  const bar = document.querySelector('.ds-appbar');
  if (p === null || bar === null) return { present: false, inBar: false, position: '', onScreen: false, hit: false, visible: false, w: 0, h: 0, top: 0 };
  const r = p.getBoundingClientRect(); const b = bar.getBoundingClientRect(); const cs = getComputedStyle(p); const over = Math.max(0, (r.height - b.height) / 2) + 1;
  const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return {
    present: true, inBar: r.top >= b.top - over && r.bottom <= b.bottom + over && bar.contains(p)   /* the 56 px buttons of the 52 px bar overhang by 2 px, like the bell and the share button */, position: cs.position, onScreen: r.left >= 0 && r.right <= innerWidth && r.top >= -over && r.bottom <= innerHeight,
    hit: at !== null && p.contains(at), visible: cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none' && Number(cs.opacity) > 0, w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top),
  };
});

/** Elements of Σήμερα matching `sel` that are on screen below the bar and have something ELSE on top at their centre (a floating button, banner or bar over them). Empty = nothing covers them.
 *  `text`: look at every drawn line of text of each element instead of the element's box (a long sentence has empty ends). Closed <details> and sheets are not looked at. */
export const coveredBy = (page: Page, sel: string, text = false) => page.evaluate(([selector, byText]) => {
  const barEl = document.querySelector('.ds-appbar')!; const bar = Math.max(barEl.getBoundingClientRect().bottom, ...[...barEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().bottom));   // the bar's 56 px buttons overhang the 52 px bar by a few px: what peeks out below them is not looked at const nav = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
  const nav = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
  const out: string[] = [];
  for (const e of document.querySelector('section.today')!.querySelectorAll(selector!)) {
    if (e.closest('.ds-sheet-layer') !== null || e.closest('.ds-appbar') !== null || !(e as HTMLElement).checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    let folded = false; for (let d = e.closest('details'); d; d = d.parentElement?.closest('details') ?? null) if (!d.open && e.closest('summary')?.parentElement !== d) folded = true;
    if (folded) continue;
    const boxes: DOMRect[] = [];
    if (byText) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent?.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); boxes.push(...rg.getClientRects()); } } else boxes.push(e.getBoundingClientRect());
    for (const r of boxes) {
      const top = Math.max(r.top, bar); const bottom = Math.min(r.bottom, nav);
      if (r.width < 2 || bottom - top < 2) continue;
      const hit = document.elementFromPoint(r.left + r.width / 2, (top + bottom) / 2);
      if (hit !== null && !e.contains(hit) && !hit.contains(e)) out.push(`${e.tagName.toLowerCase()}[${e.getAttribute('data-testid') ?? e.className}] «${(e.textContent ?? '').trim().slice(0, 30)}» under ${hit.tagName.toLowerCase()}[${hit.getAttribute('data-testid') ?? hit.className}]`);
    }
  }
  return [...new Set(out)];
}, [sel, text] as const);

/** Scrolls to `y` and waits two frames. */
export const scrollTo = (page: Page, y: number) => page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), y);
export const maxScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
