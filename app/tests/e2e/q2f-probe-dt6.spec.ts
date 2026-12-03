import { test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';

// PROBE (q-2f, do not merge): the same steps as dt-6-icons.spec.ts:15, repeated, with a timestamped log of what the harvest form shows.
// Nothing here asserts: the lines are read from the CI log («PROBE ...»). The app is not touched.
test.use({ viewport: { width: 375, height: 812 } });

const OBSERVER = `(() => {
  const log = []; window.__probe = log; let last = '';
  const snap = () => {
    const chips = [...document.querySelectorAll('[data-testid="harvest-chip"]')];
    const locks = document.querySelectorAll('[data-testid="harvest-chip"] svg[data-icon="lock"]').length;
    const txt = chips.map((c) => (c.textContent || '').trim()).join('|');
    const key = chips.length + '/' + locks + '/' + txt;
    if (key !== last) { last = key; log.push([Math.round(performance.now()), chips.length, locks, txt.slice(0, 120)]); }
  };
  new MutationObserver(snap).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  document.addEventListener('click', (e) => { const t = e.target && e.target.closest && e.target.closest('[data-testid="harvest-open"]'); if (t) log.push([Math.round(performance.now()), 'click harvest-open']); }, true);
})();`;

async function demo(page: Page): Promise<void> {
  await page.addInitScript(OBSERVER);
  await fixClock(page);
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await page.getByTestId('today-counts').waitFor();
}

const REPEAT = Number(process.env.PROBE_REPEAT ?? 60);
for (let i = 0; i < REPEAT; i++) {
  test(`probe ${String(i).padStart(2, '0')}: harvest chips and locks over time`, async ({ page }) => {
    await demo(page);
    await page.getByTestId('harvest-open').click();
    const chips = page.getByTestId('harvest-chip');
    await chips.first().waitFor({ state: 'visible' });
    const asTheSpecDoes = await chips.locator('svg[data-icon="lock"]').count();   // the very count dt-6-icons.spec.ts:15 takes at this point
    const nowIn = await page.evaluate(() => Math.round(performance.now()));
    await page.waitForTimeout(1500);
    const log = await page.evaluate(() => (window as unknown as { __probe: unknown[] }).__probe);
    const ua = i === 0 ? ` ua=${await page.evaluate(() => navigator.userAgent)}` : '';
    console.log(`PROBE ${i} specCount=${asTheSpecDoes} atMs=${nowIn} log=${JSON.stringify(log)}${ua}`);
  });
}
