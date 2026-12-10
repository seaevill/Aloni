import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { test, type Page } from '@playwright/test';
import { fixClock } from '../tests/e2e/helpers/clock';
import { iphone } from '../tests/e2e/helpers/iphone';
import { loadDemoAndSettle } from '../tests/e2e/helpers/demo';
import { goTab, openSettings, openWorkerView } from '../tests/e2e/helpers/tabs';
import { pickWorkerLang } from '../tests/e2e/helpers/worker-lang';

// ev-53: measures the main screens of the season Demo (fixed clock) at 320 / 375 / 390 / 430 / 768 px and prints one Markdown table (also written to app/ui-scan.md) to paste into a PR.
// Optional: UI_SCAN_SHOTS=<dir> (or =1) also saves a full-page PNG per screen at 320 / 375 / 390 / 430 px; fixed/sticky bars are put back in normal flow only for the capture, so they do not float mid-image.
// It reports; it never asserts. Floors are the ones the tests pin: 44 px targets, 14 px text (worker 16 px, Hindi 18 px; the Hindi dose line is the pinned 17 px exception, dv-32).
const WIDTHS = [320, 375, 390, 430, 768];
const SHOT_WIDTHS = [320, 375, 390, 430];
const SHOTS = process.env.UI_SCAN_SHOTS ? (process.env.UI_SCAN_SHOTS === '1' ? 'ui-scan-shots' : process.env.UI_SCAN_SHOTS) : '';
type Row = { screen: string; width: number; overflow: string; targets: string; small: string; axe: string; height: number };

const measure = (page: Page, floor: number, skip: string[]) => page.evaluate(([min, skipIds]) => {
  const shown = (el: Element) => { const r = el.getBoundingClientRect(); const c = getComputedStyle(el); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none'; };
  const id = (el: Element) => (el as HTMLElement).dataset.testid ?? `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0] ?? ''}`;
  const targets = [...document.querySelectorAll('button:not(:disabled), a[href], input:not([hidden]):not(:disabled), select, summary, [role="button"]')].filter((e) => shown(e) && (e.getBoundingClientRect().width < 44 || e.getBoundingClientRect().height < 44));
  const own = (el: Element) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '');
  const small = [...document.querySelectorAll('body *')].filter((e) => (own(e) || /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) && shown(e) && parseFloat(getComputedStyle(e).fontSize) < (min as number) && !(skipIds as string[]).some((s) => e.closest(`[data-testid="${s}"]`)));
  return { overflow: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight, targets: targets.map(id), small: small.map(id) };
}, [floor, skip] as [number, string[]]);

const list = (ids: string[]) => (ids.length ? `${ids.length} (${[...new Set(ids)].slice(0, 3).join(', ')})` : '0');

test('ui-scan', async ({ browser, baseURL }) => {
  const rows: Row[] = []; const failed: string[] = [];
  let page!: Page;
  const scan = async (screen: string, slug: string, width: number, floor = 14, skip: string[] = []) => {
    await page.waitForTimeout(400);
    const m = await measure(page, floor, skip);
    const axe = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    rows.push({ screen, width, overflow: m.overflow > width ? `YES ${m.overflow}` : 'no', targets: list(m.targets), small: `${list(m.small)} <${floor}px`, axe: String(axe.length), height: m.height });
    if (SHOTS && SHOT_WIDTHS.includes(width)) {
      mkdirSync(SHOTS, { recursive: true });
      // full-page capture: fixed/sticky elements (tab bar, FAB, chips) would land mid-image, so render them in normal flow just for the shot, then restore (after the measuring above)
      const flow = (on: boolean) => page.evaluate((set) => {
        const w = window as unknown as { __shotFix?: [HTMLElement, string][] };
        if (set) { w.__shotFix = []; for (const el of document.querySelectorAll<HTMLElement>('body *')) { const p = getComputedStyle(el).position; if (p === 'fixed' || p === 'sticky') { w.__shotFix.push([el, el.style.position]); el.style.position = 'static'; } } }
        else { for (const [el, v] of w.__shotFix ?? []) el.style.position = v; w.__shotFix = []; }
      }, on);
      await flow(true);
      try { await page.screenshot({ path: join(SHOTS, `${slug}-${width}.png`), fullPage: true }); } finally { await flow(false); }
    }
  };
  const step = async (name: string, width: number, fn: () => Promise<void>) => { try { await fn(); } catch (e) { failed.push(`${name} @${width}: ${String(e).split('\n')[0]}`); } };
  for (const width of WIDTHS) {
    // a fresh phone per width (the worker view is remembered by the app), already past the owner onboarding
    const context = await browser.newContext({ viewport: { width, height: 812 }, hasTouch: true, locale: 'el-GR', storageState: { cookies: [], origins: [{ origin: baseURL!, localStorage: [{ name: 'onboarding_seen', value: '1' }] }] } });
    page = await context.newPage(); page.setDefaultTimeout(15_000);
    await fixClock(page); await iphone(page);
    await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
    await step('today', width, async () => { await goTab(page, 'today'); await scan('Σήμερα', 'today', width); });
    await step('parcels', width, async () => { await goTab(page, 'parcels'); await scan('Χωράφια', 'parcels', width); });
    await step('crop', width, async () => { await goTab(page, 'crops'); await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).first().click(); await page.getByTestId('crop-detail').waitFor(); await scan('Σπανάκι (ürün sayfası)', 'crop-spinach', width); });
    await step('orders', width, async () => { await goTab(page, 'orders'); await scan('Παραγγελίες', 'orders', width); });
    await step('more', width, async () => { await goTab(page, 'more'); await scan('Άλλα', 'more', width); });
    await step('worker', width, async () => {
      await goTab(page, 'more'); await openWorkerView(page); await page.getByRole('button', { name: 'Νίκος' }).click(); await page.getByTestId('worker-app').waitFor(); await page.getByTestId('note-text').waitFor();
      await scan('Εργάτης', 'worker', width, 16);
      await pickWorkerLang(page, 'हिन्दी'); await page.getByTestId('note-text').waitFor();
      await scan('Εργάτης (hi)', 'worker-hi', width, 18, ['worker-dose']);
    });
    await context.close();
  }
  const out = ['| Screen | px | Overflow | Targets <44 px | Small text | axe serious/critical | Page height |', '|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.screen} | ${r.width} | ${r.overflow} | ${r.targets} | ${r.small} | ${r.axe} | ${r.height} |`),
    '', `Browser: ${test.info().project.use.browserName}; season Demo, fixed clock; report only, nothing here is a pass or a fail.`, ...failed.map((f) => `Not measured: ${f}`)].join('\n');
  console.log(`\n${out}\n`); writeFileSync('ui-scan.md', `${out}\n`);
});
