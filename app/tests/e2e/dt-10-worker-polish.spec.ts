import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';

// dt-10 (findings 49, 87): on the worker screens (1) the label of the button that opens a form IS the title of that form, (2) the Hindi headings breathe (line-height 1.3, the matras
// of Devanagari were clipped at 1.05) and (3) the dose line on the job card is big and bold (a 14 px line was read from an arm's length). Looks only: the dose text is never touched.
test.use({ serviceWorkers: 'block' });

async function worker(page: Page, hindi: boolean): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  if (hindi) await pickWorkerLang(page, 'हिन्दी');
  await expect(page.getByTestId('worker-job').first()).toBeVisible();
}
const label = (page: Page, id: string) => page.getByTestId(id).locator('span').last().innerText();
const ratio = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return parseFloat(c.lineHeight) / parseFloat(c.fontSize); });

test('el: the observation button says «Παρατήρηση» and the form it opens carries the same title; the harvest button and form too', async ({ page }) => {
  await worker(page, false);
  const obs = await label(page, 'worker-tab-observe'); const har = await label(page, 'worker-tab-harvest');
  expect(obs).toBe('Παρατήρηση');
  await page.getByTestId('worker-tab-observe').click();
  await expect(page.getByTestId('worker-form-title')).toHaveText(obs);
  await page.getByTestId('worker-form-back').click();
  await page.getByTestId('worker-tab-harvest').click();
  await expect(page.getByTestId('worker-form-title')).toHaveText(har);
});

test('hi: the worker headings have line-height 1.3, the job card dose line is 17 px (the --fs-18 token) bold with the same text as before', async ({ page }) => {
  await worker(page, true);
  expect(await ratio(page, 'main h1')).toBeCloseTo(1.3, 2);
  expect(await ratio(page, 'main h2')).toBeCloseTo(1.3, 2);
  const dose = page.getByTestId('worker-dose').first();
  expect(await dose.innerText(), 'the figure and the unit are the label\'s, as typed: 0,1 kg/στρ. (never rounded, the unit never dropped)').toBe('मात्रा: 0,1 kg/στρ.');
  expect(await dose.evaluate((e) => { const c = getComputedStyle(e); return [parseFloat(c.fontSize), Number(c.fontWeight)]; })).toEqual([17, 700]);
});

test('el: the dose line is big (17 px) and bold in Greek too, and the figure is exactly the one on the label (no rounding)', async ({ page }) => {
  await worker(page, false);
  const dose = page.getByTestId('worker-dose').first();
  expect(await dose.evaluate((e) => { const c = getComputedStyle(e); return [parseFloat(c.fontSize), Number(c.fontWeight)]; })).toEqual([17, 700]);
  expect(await dose.innerText(), 'the figure and the unit are the label\'s, as typed (never rounded, the unit never dropped)').toBe('Δόση: 0,1 kg/στρ.');
});
