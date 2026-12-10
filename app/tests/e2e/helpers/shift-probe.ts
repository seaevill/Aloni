import type { Page } from '@playwright/test';

// op-4 (after hata-146/150's probes): one sample per animation frame of every button that can be pressed on the Παραγγελίες tab (it has a box, is not `visibility:hidden`, and has no `inert` or `hidden` ancestor),
// recorded around an action, with NO settle wait: the wait is exactly what the app must not need. `moves` then says, per button, where it first appeared, where it settled and how often and how far it jumped in between.
export type Frame = { t: number; tops: Record<string, number> };
export type Move = { first: number; settled: number; jumps: number; maxJump: number; lastAt: number };
const TOLERANCE_PX = 1;   // sub-pixel rounding of getBoundingClientRect, nothing more

export async function recordFrames(page: Page, act: () => Promise<void>, ms = 2500): Promise<Frame[]> {
  await page.evaluate((span) => {
    const log: Frame[] = []; (window as unknown as { __frames: Frame[] }).__frames = log; const t0 = performance.now();
    const tick = (): void => {
      const tops: Record<string, number> = {};
      for (const el of document.querySelectorAll<HTMLElement>('[data-testid="orders-tab"] button[data-testid], [data-testid="orders-tab"] summary, [data-testid="orders-tab"] label')) {
        const id = el.dataset.testid ?? (el.tagName === 'LABEL' ? 'import-label' : el.tagName); if (id in tops) continue;
        const r = el.getBoundingClientRect();
        if (r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && el.closest('[inert],[hidden]') === null) tops[id] = Math.round(r.top + window.scrollY);
      }
      log.push({ t: Math.round(performance.now() - t0), tops });
      if (performance.now() - t0 < span) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, ms);
  await page.waitForTimeout(100);   // a few frames before the action
  await act();
  await page.waitForTimeout(ms + 300);
  return page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames);
}

export function moves(frames: Frame[]): Record<string, Move> {
  const settled = frames[frames.length - 1]!.tops; const out: Record<string, Move> = {};
  for (const id of Object.keys(settled)) {
    let prev: number | undefined; let first: number | undefined; const m: Move = { first: 0, settled: settled[id]!, jumps: 0, maxJump: 0, lastAt: 0 };
    for (const f of frames) {
      const y = f.tops[id]; if (y === undefined) continue; first ??= y;
      if (prev !== undefined && Math.abs(y - prev) > TOLERANCE_PX) { m.jumps++; m.maxJump = Math.max(m.maxJump, Math.abs(y - prev)); m.lastAt = f.t; }
      prev = y;
    }
    out[id] = { ...m, first: first! };
  }
  return out;
}

/** The buttons that moved after they were drawn, as readable lines (empty = nothing slid). */
export const slid = (frames: Frame[]): string[] => Object.entries(moves(frames)).filter(([, m]) => m.jumps > 0).map(([id, m]) => `${id}: drawn at ${m.first} px, jumped ${m.jumps} time(s) (max ${m.maxJump} px, last at ${m.lastAt} ms), settles at ${m.settled} px`);
