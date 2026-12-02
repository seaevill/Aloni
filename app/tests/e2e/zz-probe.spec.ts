import AxeBuilder from '@axe-core/playwright';
import { test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';
const inputs = (page: Page) => page.locator('main input.input');
for (let i = 0; i < 4; i++) test(`probe ${i}`, async ({ page }) => {
  await iphone(page);
  await goTab(page, 'parcels');
  await page.getByTestId('empty-state').locator('button').click();
  await inputs(page).nth(0).fill('Κάτω Κάμπος');
  await inputs(page).nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await page.getByTestId('parcel-open').first().click();
  await page.getByTestId('analysis-open').click();
  for (const lang of ['EL', 'TR', 'EN']) {
    await goTab(page, 'more');
    await page.getByRole('button', { name: lang, exact: true }).click();
    await goTab(page, 'parcels');
    if (!(await page.getByTestId('analysis-save').isVisible())) {
      if (!(await page.getByTestId('analysis-add-soil').isVisible())) { if (!(await page.getByTestId('analysis-open').isVisible())) await page.getByTestId('parcel-open').first().click(); await page.getByTestId('analysis-open').click(); }
      await page.getByTestId('analysis-add-soil').click();
    }
    await page.getByTestId('analysis-save').click();
    for (const ms of [0, 20, 60]) {
    await page.evaluate((m) => { document.getAnimations().forEach((a) => { a.pause(); a.currentTime = m; }); }, ms);
    const anims = await page.evaluate(() => document.getAnimations().map((a) => { const t = (a.effect as KeyframeEffect).target as HTMLElement; return `${t.className}:${getComputedStyle(t).opacity}`; }));
    const axe = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    const v = axe.violations.flatMap((x) => x.nodes.map((nd) => `${nd.html.slice(0, 110)} ${JSON.stringify(nd.any.map((q) => q.data && [q.data.fgColor, q.data.bgColor, q.data.contrastRatio, q.data.fontSize, q.data.fontWeight]))}`));
    console.log(`PROBE ${i} ${lang} anims=${JSON.stringify(anims)} viol=${v.length} at=${ms}`, v.length ? JSON.stringify(v) : '');
    }
  }
});
