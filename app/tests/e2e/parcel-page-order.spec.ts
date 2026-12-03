import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { setup, spray } from './helpers/farm';
import { loadDemoAndSettle } from './helpers/demo';

// dv-20, the parcel page order (docs/design/v2/PLAN.md §5, council S11): the drawing and the name as the page header → the key facts → Φυτεύσεις rows (each opens the crop page)
// → ONE Χρονολόγιο that also holds the sprayings (every spray line names the crop; 10 lines, then «Όλο το ιστορικό ›») → Λίπανση/Άρδευση and Κοπή/καθαρισμός → Απόδοση, Νερό
// → the field's own facts (topography, elevation, ΟΣΔΕ; unknown says «άγνωστο») and ΚΑΕΚ as the last card before Αναλύσεις. Nothing is dropped: everything is still on the page or one tap away.
test.use({ viewport: { width: 375, height: 812 } });

async function seasonParcel(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').filter({ hasText: 'Πευκάκια' }).first().click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
  await expect(page.getByTestId('kaek-card')).toBeVisible();
  let last = -1; let still = 0;
  for (let i = 0; i < 30 && still < 3; i++) { const h = await page.evaluate(() => document.documentElement.scrollHeight); still = h === last ? still + 1 : 0; last = h; await page.waitForTimeout(150); }
}
const top = (page: Page, id: string) => page.evaluate((x) => { const el = document.querySelector(`[data-testid="${x}"]`); return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : -1; }, id);

test('Πευκάκια: the sections come in the planned order and the page is short', async ({ page, browserName }) => {
  await seasonParcel(page);
  const room = browserName === 'chromium' ? 1 : 1.06;      // the limits are Chromium numbers; WebKit lays text out a little taller (screen-heights.json keeps one budget per browser for the same reason)
  const order = ['detail-key', 'detail-planting', 'timeline', 'fieldwork', 'parcel-cut', 'parcel-yield', 'water-card', 'parcel-facts', 'kaek-card', 'analysis-open'];
  const tops: number[] = [];
  for (const id of order) tops.push(await top(page, id));
  expect(tops.every((x) => x >= 0), `every section is on the page: ${JSON.stringify(Object.fromEntries(order.map((id, i) => [id, tops[i]])))}`).toBe(true);
  expect([...tops].sort((a, b) => a - b), `order ${order.join(' → ')}`).toEqual(tops);
  expect(tops[1]!, 'Φυτεύσεις top').toBeLessThanOrEqual(655 * room);
  expect(tops[2]!, 'Χρονολόγιο top').toBeLessThanOrEqual(1200 * room);
  expect(await page.evaluate(() => document.documentElement.scrollHeight), 'page height').toBeLessThanOrEqual(3005 * room);
  // ΚΑΕΚ is the last card before Αναλύσεις (only the Αναλύσεις row follows it)
  expect(await page.getByTestId('kaek-card').evaluate((el) => (el.nextElementSibling as HTMLElement | null)?.dataset.testid)).toBe('analysis-open');
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${w}`).toBeLessThanOrEqual(w);
  }
});

test('Πευκάκια: the header holds the drawing and the facts; unknown values say «άγνωστο», never a dash', async ({ page }) => {
  await seasonParcel(page);
  const key = page.getByTestId('detail-key');
  await expect(key.getByTestId('parcel-sketch')).toBeVisible();                       // the drawing is the page header
  await expect(key.getByRole('heading', { level: 1, name: 'Πευκάκια' })).toBeVisible();
  await expect(key).toContainText('Εμβαδόν');
  await expect(key).toContainText('Τελευταίος ψεκασμός');
  await expect(key.getByTestId('detail-weather')).toBeVisible();                      // today's weather as one line
  await expect(key.getByTestId('detail-cut')).toBeVisible();
  const facts = page.getByTestId('parcel-facts');
  await expect(facts).toContainText('Τοπογραφία');
  await expect(facts).toContainText('Υψόμετρο');
  await expect(facts).toContainText('Κωδικός ΟΣΔΕ');
  await expect(facts).toContainText('άγνωστο');
  await expect(facts).not.toContainText('—');
  await expect(page.getByTestId('planting-sketch-label').first()).toContainText('στρ.');   // the crop labels of the drawing
  await expect(page.getByTestId('sketch-note')).toContainText('Ενδεικτικό σχέδιο');
});

test('Πευκάκια: a mixed field says «1 από 3 ελεύθερες» in its key facts (Spinach and Rocket wait, Coriander does not); the held ones are never counted as free', async ({ page }) => {
  await seasonParcel(page);
  await expect(page.getByTestId('detail-cut-mixed')).toHaveText('1 από 3 ελεύθερες');
  await expect(page.getByTestId('detail-cut')).toHaveText(/^Κοπή από/);                    // the field as a whole still waits for the latest end
});

test('a field sprayed today shows its re-entry line in the key facts; the line is never «free»', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-save')).toBeHidden();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await expect(page.getByTestId('detail-key').getByTestId('detail-rei')).toContainText('Επανείσοδος');   // «έως …» with a signed label, «άγνωστο» without one: never free (the rule itself is tested in rei-today)
});

test('Πευκάκια: every spray line of the Χρονολόγιο names the crop, and a Φυτεύσεις row opens the crop page', async ({ page }) => {
  await seasonParcel(page);
  const crops = await page.getByTestId('detail-planting').evaluateAll((els) => els.map((e) => (e.querySelector('strong')?.textContent ?? '').split(' ')[0] ?? ''));
  expect(crops.length).toBeGreaterThanOrEqual(2);
  const sprays = page.getByTestId('timeline').locator('[data-testid="timeline-event"][data-kind="spray"]');
  expect(await sprays.count()).toBeGreaterThanOrEqual(1);
  for (const text of await sprays.allTextContents()) expect(crops.some((c) => c !== '' && text.includes(c)), `spray line «${text}» names a crop of the field`).toBe(true);
  await expect(page.getByTestId('timeline').getByTestId('timeline-event')).toHaveCount(10);   // the Demo field has exactly 10 records: no «Όλο» button
  await expect(page.getByTestId('timeline-all')).toHaveCount(0);
  await expect(page.getByTestId('detail-spray')).toHaveCount(0);                       // the separate «Τελευταίοι ψεκασμοί» list is gone: the sprayings are in the Χρονολόγιο
  await page.getByTestId('detail-planting').first().click();
  await expect(page.getByTestId('crop-detail')).toBeVisible();                         // the crop page
  await expect(page.getByTestId('crop-tips-open')).toBeVisible();                      // and the crop tips are still reachable from it
});
