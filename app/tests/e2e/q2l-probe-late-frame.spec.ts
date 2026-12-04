import { expect, test, type Locator, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';
import { settleHistory } from './helpers/sheet';

// PROBE (q-2l, do not merge): the first setup steps of helpers/farm.ts (parcels tab, parcel form, crops tab) with the rAF hold of spray-late-frame.spec.ts either from page start (A) or only after those steps (B).
// It logs how long each click took and, when a click stalls, what the page and the click were waiting on. The app is untouched.
type Win = Window & { __hold?: boolean; __held?: FrameRequestCallback[]; __calls?: number; __native?: (cb: FrameRequestCallback) => number };

async function install(page: Page, holdFromStart: boolean) {
  await page.addInitScript((start) => {
    const w = window as Win; const native = window.requestAnimationFrame.bind(window);
    w.__native = native; w.__held = []; w.__calls = 0; w.__hold = start;
    window.requestAnimationFrame = (cb) => { w.__calls = (w.__calls ?? 0) + 1; if (w.__hold) { w.__held!.push(cb); return 0; } return native(cb); };
  }, holdFromStart);
}

async function timedClick(page: Page, loc: Locator, label: string, log: string[]) {
  const t0 = Date.now();
  try { await loc.click({ timeout: 15_000 }); log.push(`${label} ok ${Date.now() - t0}ms`); } catch (e) {
    const st = await page.evaluate(async () => {
      const w = window as Win; const b = document.querySelector('[data-testid=empty-state] button') as HTMLElement | null;
      const r1 = b?.getBoundingClientRect(); await new Promise((d) => setTimeout(d, 120)); const r2 = b?.getBoundingClientRect();
      const nativeFires = await new Promise<boolean>((d) => { w.__native!(() => d(true)); setTimeout(() => d(false), 600); });
      return `held=${w.__held!.length} calls=${w.__calls} hold=${w.__hold} vis=${document.visibilityState} rs=${document.readyState} btn=${b ? 'yes' : 'no'} rect=${r1 ? `${r1.x},${r1.y},${r1.width},${r1.height}` : '-'}->${r2 ? `${r2.x},${r2.y},${r2.width},${r2.height}` : '-'} nativeRafFires=${nativeFires} anim=${document.getAnimations().length}`;
    });
    let forced = 'n/a';
    try { const f0 = Date.now(); await loc.click({ force: true, timeout: 5_000 }); forced = `force-click ok ${Date.now() - f0}ms`; } catch (e2) { forced = `force-click FAILED ${String(e2).split('\n')[0]}`; }
    log.push(`${label} STALL after ${Date.now() - t0}ms: ${st} | ${forced}`);
  }
}

for (const variant of ['A-hold-from-start', 'B-hold-after-setup'] as const) {
  for (let i = 0; i < 200; i++) {
    test(`q2l-probe ${variant} #${i}`, async ({ page }) => {
      const log: string[] = [];
      await install(page, variant.startsWith('A'));
      await iphone(page);
      await goTab(page, 'parcels');
      await timedClick(page, page.getByTestId('empty-state').locator('button'), 'parcels-add', log);
      const inputs = page.locator('main input.input');
      await inputs.nth(0).fill('Κάτω Κάμπος'); await inputs.nth(1).fill('0,5');
      await page.getByTestId('parcel-save').click();
      await expect(page.getByTestId('parcel-save')).toBeHidden();
      await settleHistory(page);
      await goTab(page, 'crops');
      await timedClick(page, page.getByTestId('empty-state').locator('button'), 'crops-add', log);
      const n = await page.evaluate(() => `held=${(window as Win).__held!.length} calls=${(window as Win).__calls}`);
      console.log(`Q2LPROBE ${variant} #${i}: ${log.join(' ; ')} | end ${n}`);
    });
  }
}
