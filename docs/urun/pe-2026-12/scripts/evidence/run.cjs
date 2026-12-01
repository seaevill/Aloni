// Instrumented runner: every user action goes through Run, which counts taps, typed characters, scrolls (count + px), choices and the screens/sheets seen.
// Scrolls are made EXPLICITLY before an action when the target is not fully visible (outside the scroll container or under a fixed bar); Playwright's own auto-scroll then has nothing to do.
const KLM = { tap: 1.1, choice: 1.35, char: 0.28, screen: 1.0, screenPx: 812 };
class Run {
  constructor(page, id, title) { Object.assign(this, { page, id, title, tLast: Date.now(), taps: 0, chars: 0, choices: 0, pickers: 0, scrolls: [], where: [], steps: [], facts: [], t0: Date.now() }); }
  async settle(ms = 350) { await this.page.waitForTimeout(ms); }
  async here() {
    const w = await this.page.evaluate(() => {
      const sh = [...document.querySelectorAll('.ds-sheet')].filter((e) => e.checkVisibility()).pop();
      if (sh) return 'sheet «' + (sh.querySelector('h2')?.textContent?.trim() ?? '') + '»';
      const wk = document.querySelector('[data-testid="worker-app"]');
      if (wk) { const on = wk.querySelector('[data-testid^="worker-tab-"][aria-pressed="true"]'); return 'worker screen · ' + (on?.textContent?.trim() ?? ''); }
      const h1 = [...document.querySelectorAll('main h1')].find((e) => e.checkVisibility());
      return 'screen «' + (h1?.textContent?.replace(/ΕΠΙΔΕΙΞΗ$/, '').trim() ?? '?') + '» ' + location.hash.replace(/\/sheet\/.*/, '');
    });
    if (this.where[this.where.length - 1] !== w) this.where.push(w);
    return w;
  }
  async reveal(loc, why = '') {
    const page = this.page; await loc.waitFor({ state: 'visible', timeout: 8000 });
    const info = await loc.evaluate((el) => {
      const scrollable = (e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1; };
      let c = el.parentElement; while (c && c !== document.body && c !== document.documentElement && !scrollable(c)) c = c.parentElement;
      const doc = !c || c === document.body || c === document.documentElement;
      const r = el.getBoundingClientRect();
      let top = 0, bottom = innerHeight;
      const fixedAnc = (() => { for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') return e; return null; })();
      if (!doc) { const cr = c.getBoundingClientRect(); top = Math.max(0, cr.top); bottom = Math.min(innerHeight, cr.bottom); }
      else if (!fixedAnc) {
        for (const e of document.querySelectorAll('body *')) {
          const s = getComputedStyle(e); if (s.position !== 'fixed' && s.position !== 'sticky') continue; if (!e.checkVisibility() || e.contains(el)) continue;
          const b = e.getBoundingClientRect(); if (b.width < innerWidth * 0.6 || b.height === 0 || b.height > innerHeight / 2) continue;      // full-width bars only (the round «+» is not one)
          if (b.top <= 1 && b.bottom > 0) top = Math.max(top, b.bottom);
          if (b.bottom >= innerHeight - 1 && b.top < innerHeight) bottom = Math.min(bottom, b.top);
        }
      }
      const pad = 8; let delta = 0;
      if (r.top < top) delta = r.top - top - pad;
      else if (r.bottom > bottom) delta = r.height > bottom - top ? r.top - top - pad : r.bottom - bottom + pad;
      if (delta === 0 || (fixedAnc && doc)) return { delta: 0, moved: 0 };
      const before = doc ? scrollY : c.scrollTop;
      if (doc) window.scrollBy(0, delta); else c.scrollBy(0, delta);
      const after = doc ? scrollY : c.scrollTop;
      return { delta, moved: after - before, doc, container: doc ? 'page' : (c.className || c.tagName) };
    });
    if (info.moved !== 0) { this.scrolls.push({ px: Math.abs(info.moved), dir: info.moved > 0 ? 'down' : 'up', container: info.container, why }); await this.settle(250); }
    return info;
  }
  async see(loc, label) { await this.reveal(loc, 'read ' + label); const txt = (await loc.innerText()).replace(/\s+/g, ' ').trim(); this.steps.push({ act: 'read', label, text: txt }); await this.here(); this.tLast = Date.now(); return txt; }
  async tap(loc, label, { choice = false, wait = 450 } = {}) {
    await this.reveal(loc, 'tap ' + label); await loc.click({ timeout: 8000 }); this.taps += 1; if (choice) this.choices += 1;
    this.steps.push({ act: choice ? 'tap (choice)' : 'tap', label }); await this.settle(wait); await this.here(); this.tLast = Date.now();
  }
  async type(loc, text, label) { await this.reveal(loc, 'type ' + label); await loc.click(); this.taps += 1; await loc.fill(text); this.chars += [...text].length; this.steps.push({ act: 'type', label, text }); await this.settle(250); await this.here(); this.tLast = Date.now(); }
  /** a native date/time picker: counted as open + done (2 taps) and one choice; the wheel spinning itself is not modelled */
  async pick(loc, value, label) { await this.reveal(loc, 'pick ' + label); await loc.click(); await loc.fill(value); this.taps += 2; this.choices += 1; this.pickers += 1; this.steps.push({ act: 'picker', label, text: value }); await this.settle(250); await this.here(); this.tLast = Date.now(); }
  /** looks without acting (not counted): is the element inside the viewport right now? */
  async check(loc, label) {
    if (await loc.count() === 0) { this.facts.push(`${label}: not present`); return undefined; }
    const v = await loc.first().evaluate((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), text: el.innerText.replace(/\s+/g, ' ').trim(), inView: r.bottom > 0 && r.top < innerHeight }; });
    this.facts.push(`${label}: «${v.text}» ${v.inView ? 'is in view' : `is OUT of view (its top is at ${v.top} px of the viewport; a scroll of ${Math.abs(v.top) + 8} px would be needed to see it)`}`);
    return v;
  }
  fact(s) { this.facts.push(s); }
  result(completed, blocker = '') {
    const px = this.scrolls.reduce((a, s) => a + s.px, 0);
    const klm = { taps: +(this.taps * KLM.tap).toFixed(2), choices: +(this.choices * KLM.choice).toFixed(2), typing: +(this.chars * KLM.char).toFixed(2), scrolling: +(px / KLM.screenPx * KLM.screen).toFixed(2) };
    return { id: this.id, title: this.title, completed, blocker, taps: this.taps, chars: this.chars, choices: this.choices, pickers: this.pickers, scrollCount: this.scrolls.length, scrollPx: Math.round(px), scrolls: this.scrolls, screens: this.where, steps: this.steps, facts: this.facts, wallMs: this.tLast - this.t0, klm, klmTotal: +(klm.taps + klm.choices + klm.typing + klm.scrolling).toFixed(1) };
  }
}
module.exports = { Run, KLM };
