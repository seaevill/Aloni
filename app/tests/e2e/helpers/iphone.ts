import type { Page } from '@playwright/test';
import { loadDemoAndSettle } from './demo';
import { goTab } from './tabs';

// 375 px WebKit helper: every screen × language × state (empty farm, demo farm). Console errors fail the run.
export const LANGS = ['EL', 'TR', 'EN'] as const;
export const ROUTES = ['today', 'crops', 'parcels', 'stock', 'more', 'info', 'photos', 'parcel-form', 'product-form', 'money'] as const;
export type Lang = (typeof LANGS)[number];
export type Route = (typeof ROUTES)[number];
export type State = 'empty' | 'demo';


// TEMPORARY PROBE (q-3r), never merged: which ResizeObserver is left undelivered when WebKit reports the loop error.
const RO_PROBE = `(() => {
  const Real = window.ResizeObserver; if (!Real) return;
  const log = []; const seen = []; let frame = 0; let delivering = '';
  const tick = () => { frame++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const desc = (e) => { if (!e || !e.tagName) return String(e); let d = 0; for (let p = e; p; p = p.parentElement) d++; const id = e.getAttribute('data-testid'); return e.tagName.toLowerCase() + (id ? '[' + id + ']' : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ').join('.') : '') + ' d=' + d + (e.isConnected ? '' : ' DETACHED'); };
  const size = (e) => e.offsetWidth + 'x' + e.offsetHeight + '/' + e.clientWidth + 'x' + e.clientHeight;
  const note = (s) => { log.push(frame + ' ' + Math.round(performance.now()) + ' ' + (delivering ? '(in ' + delivering + ') ' : '') + s); if (log.length > 90) log.shift(); };
  const snap = () => { const m = new Map(); for (const e of document.body ? document.body.querySelectorAll('*') : []) m.set(e, e.offsetHeight + '@' + e.offsetTop); return m; };
  let shot = new Map();
  const changed = () => { const out = []; const now = snap(); for (const [e, v] of now) { const was = shot.get(e); if (was === undefined) { if (!shot.has(e.parentElement)) continue; out.push('NEW ' + desc(e) + ' ' + v); } else if (was !== v) out.push(desc(e) + ' ' + was + '>' + v); } for (const e of shot.keys()) if (!now.has(e)) out.push('GONE ' + desc(e)); return out.slice(0, 40); };
  new MutationObserver((l) => { for (const r of l.slice(0, 6)) note('mut ' + r.type + ' ' + desc(r.target.nodeType === 1 ? r.target : r.target.parentElement) + ' ' + (r.attributeName || '') + ' +' + [...r.addedNodes].map((n) => (n.nodeType === 1 ? desc(n) : n.nodeName)).join(',') + ' -' + r.removedNodes.length); }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  window.ResizeObserver = class extends Real {
    constructor(cb) {
      const rec = { id: 'ro' + seen.length, at: (new Error().stack || '').split('\\n').slice(1, 4).join(' | '), t: new Map() };
      super((entries, o) => { delivering = rec.id; for (const x of entries) { rec.t.set(x.target, size(x.target)); note(rec.id + ' got ' + desc(x.target) + ' ' + size(x.target) + ' cr ' + x.contentRect.width + 'x' + x.contentRect.height); } const body = entries.some((x) => x.target === document.body); if (body) { shot = snap(); queueMicrotask(() => note('micro after ' + rec.id + ' ' + size(document.body))); } try { cb(entries, o); } finally { delivering = ''; if (body) note('end cb ' + size(document.body)); } });
      this.rec = rec; seen.push(rec);
    }
    observe(e, o) { if (!this.rec.t.has(e)) this.rec.t.set(e, 'never'); note(this.rec.id + ' observe ' + desc(e) + ' ' + size(e)); super.observe(e, o); }
    unobserve(e) { this.rec.t.delete(e); super.unobserve(e); }
    disconnect() { note(this.rec.id + ' disconnect'); this.rec.t.clear(); super.disconnect(); }
  };
  window.addEventListener('error', (ev) => {
    if (!String(ev.message).includes('ResizeObserver')) return;
    const pending = [];
    for (const r of seen) for (const [e, was] of r.t) if (was !== size(e)) pending.push({ ro: r.id, el: desc(e), was, now: size(e), at: r.at });
    console.log('ROPROBE ' + JSON.stringify({ changed: changed(), fonts: document.fonts.status, anim: document.getAnimations().map((a) => (a.animationName || a.transitionProperty) + ' ' + desc(a.effect.target)), frame, url: location.pathname + location.search, vw: innerWidth + 'x' + innerHeight, sh: document.documentElement.scrollHeight, pending, observers: seen.filter((r) => r.t.size).map((r) => r.id + ' ' + [...r.t.keys()].map(desc).join(', ') + ' @' + r.at), log }));
  }, true);
})();`;

export async function iphone(page: Page): Promise<string[]> {
  const errors: string[] = [];
  await page.addInitScript(RO_PROBE);
  page.on('console', (m) => { if (m.text().startsWith('ROPROBE')) process.stdout.write(m.text() + '\n'); });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${m.text()} ${m.location().url}`); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/');
  return errors;
}

const tab = (page: Page, id: string) => goTab(page, id);

export async function goTo(page: Page, route: Route): Promise<void> {
  if (route === 'parcel-form') { await tab(page, 'parcels'); await page.getByTestId('empty-state').locator('button').click(); } else if (route === 'product-form') { await tab(page, 'stock'); await page.getByTestId('empty-state').locator('button').click(); } else if (route === 'photos') { await tab(page, 'today'); await tab(page, 'more'); await page.getByTestId('open-photos').click(); } else if (route === 'money') { await tab(page, 'more'); await page.getByTestId('open-money').click(); } else if (route === 'info') { await tab(page, 'more'); await page.getByTestId('open-info').click(); } else await tab(page, route);
}

/** Visits every screen in every language, first with an empty farm, then with the demo farm loaded. */
export async function eachScreen(page: Page, visit: (at: { lang: Lang; route: Route; state: State }) => Promise<void>): Promise<void> {
  for (const state of ['empty', 'demo'] as const) {
    await tab(page, 'today'); // leaves the Information sub-screen (More keeps its state while it stays open)
    if (state === 'demo') { await tab(page, 'more'); await page.getByTestId('open-settings').click(); await loadDemoAndSettle(page); }
    for (const lang of LANGS) {
      await tab(page, 'today');
      await tab(page, 'more');
      await page.getByRole('button', { name: lang, exact: true }).click();
      for (const route of ROUTES) {
        if ((route === 'parcel-form' || route === 'product-form') && state === 'demo') continue; // the demo farm has no «add» (the form is reached from the empty list)
        await goTo(page, route);
        await visit({ lang, route, state });
      }
    }
  }
}
