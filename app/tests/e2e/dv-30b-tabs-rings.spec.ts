import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';
import { openCutList } from './helpers/cut-list';

// dv-30b: (1) the SELECTED tab is a dark ink pill with a bold label, the others stay light with the 600 label, and choosing a tab wraps no label and keeps the bar height (a column moves by a few px at most);
// (2) every waiting ring carries NUMBER + UNIT at every size, the arc is at least 4 px thick, and the number is exactly what the rule computed (data-days), never rounded again.
const lum = (css: string): number => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(css); if (!m || /, 0\)$/.test(css)) return 1; const [r, g, b] = [m[1], m[2], m[3]].map((v) => Number(v) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };

async function bar(page: Page) {
  return page.evaluate(() => {
    const nav = document.querySelector('nav.tabs')!;
    return {
      height: Math.round(nav.getBoundingClientRect().height),
      cols: [...nav.querySelectorAll<HTMLElement>('button')].map((b) => {
        const l = b.querySelector<HTMLElement>('.lbl')!; const ico = b.querySelector<HTMLElement>('.ico')!;
        const range = document.createRange(); range.selectNodeContents(l);
        return { tab: b.dataset.tab ?? '', current: b.getAttribute('aria-current') === 'page', weight: getComputedStyle(l).fontWeight, w: Math.round(b.getBoundingClientRect().width * 10) / 10, lw: Math.round(l.getBoundingClientRect().width * 10) / 10, lines: range.getClientRects().length, pill: getComputedStyle(ico).backgroundColor, icon: getComputedStyle(ico).color };
      }),
    };
  });
}

for (const width of [320, 375]) {
  test(`tab bar at ${width} px, el/tr/en: the selected tab is a dark ink pill + bold label; picking a tab wraps no label and does not change the bar`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 812 });
    await iphone(page);
    await page.getByTestId('empty-state').locator('button').nth(1).click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    for (const lang of ['EL', 'TR', 'EN']) {
      await goTab(page, 'more');
      await page.getByRole('button', { name: lang, exact: true }).click();
      const seen: Array<Awaited<ReturnType<typeof bar>>> = [];
      for (const tab of ['today', 'crops', 'parcels', 'orders', 'more']) {
        await goTab(page, tab);
        await page.waitForTimeout(150);
        const a = await bar(page); seen.push(a);
        const at = `${lang}/${tab}@${width}`;
        const cur = a.cols.filter((c) => c.current);
        expect(cur.map((c) => c.tab), `${at}: one selected tab`).toEqual([tab]);
        expect(lum(cur[0]!.pill), `${at}: the selected pill is dark ink`).toBeLessThan(0.08);
        expect(lum(cur[0]!.icon), `${at}: its icon is light on it`).toBeGreaterThan(0.6);
        expect(cur[0]!.weight, `${at}: bold label`).toBe('700');
        for (const c of a.cols.filter((x) => !x.current)) { expect(c.weight, `${at} ${c.tab}`).toBe('600'); expect(lum(c.pill), `${at} ${c.tab}: not dark`).toBeGreaterThan(0.6); }
        for (const c of a.cols) expect(c.lines, `${at} ${c.tab}: one line`).toBe(1);
      }
      for (const a of seen) {
        expect(a.height, `${lang}@${width}: the bar keeps its height`).toBe(seen[0]!.height);
        a.cols.forEach((c, i) => expect(Math.abs(c.w - seen[0]!.cols[i]!.w), `${lang}@${width} ${c.tab}: choosing another tab moves a column by a few px at most (the bold label is a little wider)`).toBeLessThanOrEqual(4));
      }
    }
  });
}

test('rings: number + unit at every size, the arc is >= 4 px, the number is the rule\'s (small: ημ., sheet: ημέρες)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await spray(page);
  await page.getByTestId('spray-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const card = (await openCutList(page)).getByTestId('cut').first();
  const small = card.getByTestId('wait-ring');
  await expect(small).toBeVisible();
  const days = Number(await small.getAttribute('data-days'));
  expect(days).toBeGreaterThan(0);
  const read = (el: ReturnType<Page['locator']>) => el.evaluate((e) => {
    const svg = e.querySelector('svg')!; const fill = e.querySelector('.ds-ring-fill')!;
    const px = parseFloat(getComputedStyle(fill).strokeWidth) * svg.getBoundingClientRect().width / 100;
    const c = e.querySelector('.ds-ring-center')!.getBoundingClientRect(); const u = e.querySelector('.ds-ring-unit')!.getBoundingClientRect(); const n = e.querySelector('.ds-ring-days')!.getBoundingClientRect();
    return { number: e.querySelector('.ds-ring-days')!.textContent, unit: e.querySelector('.ds-ring-unit')?.textContent ?? '', arc: Math.round(px * 10) / 10, inside: u.left >= c.left - 1 && u.right <= c.right + 1 && n.left >= c.left - 1 && n.right <= c.right + 1, size: Math.round(svg.getBoundingClientRect().width) };
  });
  const s = await read(small);
  expect(s.number, 'the small ring says the days the rule computed').toBe(String(days));
  expect(s.unit, 'small ring unit').toBe('ημ.');
  expect(s.arc, 'small ring arc is at least 4 px').toBeGreaterThanOrEqual(4);
  expect(s.inside, 'number and unit stay inside the ring').toBe(true);
  await card.click();
  const big = page.getByTestId('sheet-wait').getByTestId('wait-ring');
  const b = await read(big);
  expect(b.number).toBe(String(days));
  expect(b.unit, 'big ring unit').toBe(days === 1 ? 'ημέρα' : 'ημέρες');
  expect(b.arc, 'big ring arc').toBeGreaterThanOrEqual(4);
  expect(b.size).toBe(160);
});
