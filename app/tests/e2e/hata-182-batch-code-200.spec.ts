import { expect, test, type Locator, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openStock } from './helpers/tabs';

// hata-182: a batch code broke at its hyphen («Παρτίδα PR04-» / «A», «AB-|1234-56») and a long code without one broke in the middle («LOT20261|234567»).
// No character was lost, but a record read in two pieces can be read wrong (safety rule 1). The code stays whole on one line, smaller if it has to be.
const CODES = ['PR04-A', 'A-12', 'AB-1234-56', 'LOT20261234567'];
const LONG = 'ABCD-2026-12-27-KALAMATA-MEGARA-000123456789';   // longer than any line at the 14 px floor: it may wrap, but nothing leaves the box
const WIDTHS = [320, 375, 430];

async function seed(page: Page, codes: string[]): Promise<void> {
  await openStock(page);
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('input.input').nth(0).fill('Kocide 2000');
  await page.getByRole('button', { name: 'Μυκητοκτόνο' }).click();
  await page.getByRole('button', { name: 'Κιλά (kg)' }).click();
  await page.getByTestId('product-save').click();
  await page.getByTestId('stock-open').click();
  for (const code of codes) {
    await page.getByTestId('receive-open').click();
    await page.locator('main input.input').nth(0).fill(code);
    await page.locator('input[type=date]').fill('2028-03-31');
    await page.locator('main input.input').nth(2).fill('4,5');
    await page.getByTestId('receive-save').click();
    await expect(page.getByTestId('lot').filter({ hasText: code })).toBeVisible();
  }
}

/** Where the code is drawn inside `box`: on how many lines, whether it stays inside the box, and how big. */
const drawn = (box: Locator, code: string) => box.evaluate((el, code) => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode() as Text | null;
  while (node && !node.data.includes(code)) node = walker.nextNode() as Text | null;
  if (!node) return { lines: 0, inside: false, px: 0 };
  const range = document.createRange();
  range.setStart(node, node.data.indexOf(code)); range.setEnd(node, node.data.indexOf(code) + code.length);
  const rects = [...range.getClientRects()].filter((r) => r.width > 0);
  const outer = el.getBoundingClientRect(); const css = getComputedStyle(el);
  const left = outer.left + parseFloat(css.paddingLeft); const right = outer.right - parseFloat(css.paddingRight);
  return { lines: new Set(rects.map((r) => Math.round(r.top))).size, inside: rects.every((r) => r.left >= left - 0.5 && r.right <= right + 0.5), px: parseFloat(getComputedStyle(node.parentElement!).fontSize) };
}, code);

async function whole(box: Locator, code: string, at: string, lines = 1): Promise<void> {
  await expect.poll(async () => { const d = await drawn(box, code); return { lines: lines === 0 ? 0 : d.lines, inside: d.inside, readable: d.px >= 14 }; }, { message: at }).toEqual({ lines, inside: true, readable: true });
}

async function openLang(page: Page, lang: string): Promise<void> {
  await goTab(page, 'crops'); await goTab(page, 'more');   // not from Σήμερα: there, at 200 %, the weather card takes the tap meant for «Άλλα» (reported apart)
  await page.getByRole('button', { name: lang, exact: true }).click();
  await openStock(page);
  await page.getByTestId('stock-open').click();
  await expect(page.getByTestId('lot').first()).toBeVisible();
}

for (const size of [100, 200]) {
  test(`${size} % text: a batch code is one whole line on the lot card and in the lot's heading, el/tr/en, plain and Daylight`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 375, height: 667 });
    const errors = await iphone(page);
    await page.addStyleTag({ content: `html { font-size: ${size}%; } html[data-sun] { font-size: ${size * 1.125}%; } .toast { display: none !important; }` });   // the «saved» note stands over the buttons at 200 %: not what is measured here
    await seed(page, CODES);
    for (const sun of [false, true]) {
      for (const lang of ['EL', 'TR', 'EN']) {
        await openLang(page, lang);
        await page.evaluate((on) => { document.documentElement.toggleAttribute('data-sun', on); }, sun);
        for (const code of CODES) {
          const card = page.getByTestId('lot').filter({ hasText: code });
          for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: 667 });
            await whole(card, code, `card ${code} ${lang} ${sun ? 'sun ' : ''}${width}px`);
            // at normal text a code that already fits is not made smaller
            if (size === 100) expect((await drawn(card, code)).px, `${code} ${width}px`).toBe(await card.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)));
          }
          await card.getByTestId('lot-detail-open').click();
          const heading = page.getByTestId('lot-detail').locator('h1');
          for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: 667 });
            await whole(heading, code, `heading ${code} ${lang} ${sun ? 'sun ' : ''}${width}px`);
          }
          await page.getByTestId('lot-detail').locator('.ds-appbar-back').click();
        }
      }
    }
    expect(errors).toEqual([]);
  });
}

test('200 % text: a code too long for any line at a readable size wraps inside its card and heading, every character kept', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await iphone(page);
  await page.addStyleTag({ content: 'html { font-size: 200%; } .toast { display: none !important; }' });
  await seed(page, [LONG]);
  const card = page.getByTestId('lot');
  await expect(card).toContainText(LONG);
  await expect.poll(async () => { const d = await drawn(card, LONG); return { wrapped: d.lines > 1, inside: d.inside, readable: d.px >= 14 }; }).toEqual({ wrapped: true, inside: true, readable: true });
  await card.getByTestId('lot-detail-open').click();
  const heading = page.getByTestId('lot-detail').locator('h1');
  await expect(heading).toContainText(LONG);
  await expect.poll(async () => { const d = await drawn(heading, LONG); return { inside: d.inside, readable: d.px >= 14 }; }).toEqual({ inside: true, readable: true });
});

// bekçi #1481: the small title of the scrolled bar draws the same heading. It must look as plain text does (one line, the code's start seen, cut with «…»), never lose the whole code or wrap.
for (const size of [100, 200]) {
  test(`${size} % text: the small title in the scrolled bar is drawn as plain text, the code is not lost and the bar does not grow`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 375, height: 667 });
    await iphone(page);
    await page.addStyleTag({ content: `html { font-size: ${size}%; } .toast { display: none !important; } .ds-appbar-small { transition: none !important; }` });
    await seed(page, ['LOT20261234567', LONG]);
    for (const lang of ['EL', 'EN']) {
      await openLang(page, lang);
      for (const code of ['LOT20261234567', LONG]) {
        await page.getByTestId('lot').filter({ hasText: code }).getByTestId('lot-detail-open').click();
        const bar = page.getByTestId('appbar');
        const small = page.getByTestId('appbar-small').first();
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 360 });   // short, so that the heading can leave under the bar
          await expect(async () => {
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await expect(small).toHaveAttribute('data-shown', 'yes', { timeout: 1000 });
          }).toPass();
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
          const at = `${code} ${lang} ${width}px`;
          const drawnBar = await bar.screenshot();
          const height = (await bar.boundingBox())!.height;
          // the same bar with the same words as one text node
          await small.evaluate((e) => { const plain = e.cloneNode(false) as HTMLElement; plain.textContent = e.textContent; plain.id = 'plain'; e.after(plain); (e as HTMLElement).style.display = 'none'; });
          expect((await bar.boundingBox())!.height, at).toBe(height);
          expect((await bar.screenshot()).equals(drawnBar), at).toBe(true);
          await small.evaluate((e) => { document.getElementById('plain')!.remove(); (e as HTMLElement).style.display = ''; });
        }
        await page.setViewportSize({ width: 375, height: 667 });
        await page.getByTestId('lot-detail').locator('.ds-appbar-back').click();
      }
    }
  });
}
