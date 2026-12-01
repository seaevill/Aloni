import { test } from '@playwright/test';
import { iphone, LANGS } from './helpers/iphone';
import { loadDemoAndSettle } from './helpers/demo';
import { goTab } from './helpers/tabs';

// TEMPORARY probe for hata-45 (removed before merge): the steps of hata-35-wx-none-target many times over, with a timeline of what the page did.
for (let i = 0; i < 240; i++) {
  test(`probe45 #${i}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      const w = window as unknown as { __p: string[] };
      w.__p = [];
      const t0 = performance.now();
      const log = (s: string) => { try { w.__p.push(`${Math.round(performance.now() - t0)} ${s}`); } catch { /* */ } };
      for (const op of ['pushState', 'replaceState'] as const) { const o = history[op].bind(history); history[op] = (s: unknown, t: string, u?: string | URL | null) => { log(`${op} ${String(u)}`); return o(s, t, u); }; }
      for (const op of ['back', 'forward'] as const) { const o = history[op].bind(history); history[op] = () => { log(op); return o(); }; }
      for (const ev of ['popstate', 'hashchange', 'beforeunload', 'pagehide', 'pageshow', 'visibilitychange']) addEventListener(ev, () => log(`event ${ev} ${location.hash}`));
      const desc = (n: EventTarget | null) => { const el = n as HTMLElement | null; return el && el.tagName ? `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)}[${el.getAttribute('data-testid') ?? el.getAttribute('data-tab') ?? ''}]` : String(n); };
      for (const ev of ['pointerdown', 'mousedown', 'mouseup', 'click'] as const) addEventListener(ev, (e) => { const m = e as MouseEvent; if (m.clientY > 560) log(`${ev} target=${desc(e.target)} atPoint=${desc(document.elementFromPoint(m.clientX, m.clientY))} y=${Math.round(m.clientY)}`); }, true);
      let todayBtn: Element | null = null;
      const nodes = () => { const b = document.querySelector('nav.tabs [data-tab=today]'); if (b && b !== todayBtn) { log(todayBtn ? 'NAV TODAY BUTTON REPLACED' : 'nav today button first seen'); todayBtn = b; } };
      addEventListener('DOMContentLoaded', () => { new MutationObserver(nodes).observe(document.documentElement, { subtree: true, childList: true }); });
      addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest?.('nav.tabs button, [data-testid=demo-load], .seg button'); if (b) log(`click ${b.getAttribute('data-tab') ?? b.getAttribute('data-testid') ?? b.textContent} trusted=${e.isTrusted}`); }, true);
      addEventListener('error', (e) => log(`error ${e.message}`));
      addEventListener('unhandledrejection', (e) => log(`rejection ${String(e.reason).slice(0, 200)}`));
      const shown = () => `${document.querySelector('main > section, main > .more-v2')?.className ?? '?'}|cur=${document.querySelector('nav.tabs [aria-current]')?.getAttribute('data-tab')}|lang=${document.documentElement.lang}`;
      let last = '';
      const tick = () => { const s = shown(); if (s !== last) { last = s; log(`screen ${s}`); } };
      addEventListener('DOMContentLoaded', () => { new MutationObserver(tick).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'class'] }); });
    });
    const errs: string[] = [];
    await iphone(page);
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e).slice(0, 300)}`));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(`console ${m.text().slice(0, 300)}`); });
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) errs.push(`navigated ${f.url()}`); });
    await goTab(page, 'more');
    await page.getByTestId('open-settings').click();
    await loadDemoAndSettle(page);
    let step = '';
    try {
      for (const lang of LANGS) {
        step = `${lang} today#1`; await goTab(page, 'today');
        step = `${lang} more`; await goTab(page, 'more');
        step = `${lang} lang`; await page.getByRole('button', { name: lang, exact: true }).click();
        step = `${lang} today#2`; await goTab(page, 'today');
        step = `${lang} conditions`; await page.getByTestId('conditions').waitFor({ timeout: 15_000 });
      }
      if (process.env.P45_ALWAYS) console.log((await page.evaluate(() => (window as unknown as { __p: string[] }).__p)).join('\n'));
    } catch (e) {
      const timeline = await page.evaluate(() => (window as unknown as { __p: string[] }).__p).catch(() => ['(no timeline)']);
      console.log(`PROBE45 FAIL #${i} at ${step}: ${String(e).slice(0, 120)}\nerrs=${JSON.stringify(errs)}\nhash=${await page.evaluate(() => location.hash).catch(() => '?')}\n${timeline.join('\n')}`);
      throw e;
    }
  });
}
