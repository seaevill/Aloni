import { type Locator, type Page } from '@playwright/test';

// pe-3: a counting driver for the task-budget spec. Every user action goes through Count: taps (a tap that focuses a text field counts), typed characters, choices (a tap that picks one option among several shown together),
// scrolled pixels (made EXPLICITLY before an action when the target is not fully visible in its scroll container, outside the fixed bars; the smallest move that shows it, plus 8 px) and the screens/sheets seen.
// A native date/time picker counts as 2 taps and 1 choice. No fixed sleeps: a step waits for the target to hold still for a few frames.
export type Cost = { taps: number; chars: number; choices: number; scrollPx: number; screens: number };

export class Count {
  taps = 0; chars = 0; choices = 0; scrollPx = 0; private where: string[] = [];
  constructor(readonly page: Page) {}

  private async here(): Promise<void> {
    const w = await this.page.evaluate(() => {
      const sh = [...document.querySelectorAll('.ds-sheet')].filter((e) => e.checkVisibility()).pop();
      if (sh) return `sheet ${sh.querySelector('h2')?.textContent?.trim() ?? ''}`;
      const wk = document.querySelector('[data-testid="worker-app"]');
      if (wk) return `worker ${wk.querySelector('[data-testid="worker-form-back"]') ? (wk.querySelector('[data-testid="observe-save"]') ? 'observe' : 'harvest') : 'jobs'}`;   // dv-22: no tabs: home, or the form that is open
      return `screen ${[...document.querySelectorAll('main h1')].find((e) => e.checkVisibility())?.textContent?.trim() ?? '?'} ${location.hash.replace(/\/sheet\/.*/, '')}`;
    });
    if (this.where[this.where.length - 1] !== w) this.where.push(w);
  }

  /** Scrolls the nearest scroll container (or the page) by the smallest amount that puts the whole target between the fixed bars. */
  private async reveal(loc: Locator): Promise<void> {
    await loc.waitFor({ state: 'visible' });
    const moved = await loc.evaluate(async (el) => {
      for (let i = 0, last = '', still = 0; i < 90 && still < 3; i++) {    // wait until it holds still (a sheet slides in)
        const r = el.getBoundingClientRect(); const s = `${Math.round(r.top)}/${Math.round(r.height)}`;
        still = s === last ? still + 1 : 0; last = s;
        await new Promise((ok) => requestAnimationFrame(ok));
      }
      const scrollable = (e: Element) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1;
      let c: Element | null = el.parentElement; while (c && c !== document.body && c !== document.documentElement && !scrollable(c)) c = c.parentElement;
      const doc = !c || c === document.body || c === document.documentElement;
      let fixedAnc = false; for (let e: Element | null = el; e; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') { fixedAnc = true; break; }
      let top = 0; let bottom = innerHeight;
      if (!doc) { const cr = c!.getBoundingClientRect(); top = Math.max(0, cr.top); bottom = Math.min(innerHeight, cr.bottom); }
      else if (!fixedAnc) {
        for (const e of document.querySelectorAll('body *')) {   // full-width fixed or sticky bars (the tab bar, the app bar) hide what is under them; the round «+» is not one
          const st = getComputedStyle(e); if ((st.position !== 'fixed' && st.position !== 'sticky') || !e.checkVisibility() || e.contains(el)) continue;
          const b = e.getBoundingClientRect(); if (b.width < innerWidth * 0.6 || b.height === 0 || b.height > innerHeight / 2) continue;
          if (b.top <= 1 && b.bottom > 0) top = Math.max(top, b.bottom);
          if (b.bottom >= innerHeight - 1 && b.top < innerHeight) bottom = Math.min(bottom, b.top);
        }
      }
      const r = el.getBoundingClientRect(); const pad = 8; let delta = 0;
      if (r.top < top) delta = r.top - top - pad; else if (r.bottom > bottom) delta = r.height > bottom - top ? r.top - top - pad : r.bottom - bottom + pad;
      if (delta === 0 || (fixedAnc && doc)) return 0;
      const before = doc ? scrollY : (c as HTMLElement).scrollTop;
      if (doc) window.scrollBy(0, delta); else (c as HTMLElement).scrollBy(0, delta);
      return Math.abs((doc ? scrollY : (c as HTMLElement).scrollTop) - before);
    });
    this.scrollPx += moved;
  }

  /** Reading counts what the scrolling costs, not a tap. Returns the text. */
  async see(loc: Locator): Promise<string> { await this.reveal(loc); await this.here(); return (await loc.innerText()).replace(/\s+/g, ' ').trim(); }
  async tap(loc: Locator, choice = false): Promise<void> { await this.reveal(loc); await this.here(); await loc.click(); this.taps += 1; if (choice) this.choices += 1; }
  async type(loc: Locator, text: string): Promise<void> { await this.reveal(loc); await this.here(); await loc.click(); this.taps += 1; await loc.fill(text); this.chars += [...text].length; }
  async pick(loc: Locator, value: string): Promise<void> { await this.reveal(loc); await this.here(); await loc.click(); await loc.fill(value); this.taps += 2; this.choices += 1; }

  /** The screen is named when its target is in view, before the action (right after a tap the old screen may still be on show: WebKit), and once more at the end. */
  async cost(): Promise<Cost> { await this.here(); return { taps: this.taps, chars: this.chars, choices: this.choices, scrollPx: Math.round(this.scrollPx), screens: this.where.length }; }
}
