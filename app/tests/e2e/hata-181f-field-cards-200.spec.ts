import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { settleLayout, tapSettled } from './helpers/settle';
import { goTab, openSettings } from './helpers/tabs';

// hata-181f (1): at 200 % text the field page broke words and numbers in the middle: the field-work card (day and month names, quantities), the «recorded yield» card and the ΚΑΕΚ number.
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];

async function openFields(page: Page, lang: string, load: 'demo-load' | 'demo-season-load'): Promise<number> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page); await loadDemoAndSettle(page, load);
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-open').first()).toBeVisible();
  return page.getByTestId('parcel-open').count();
}

async function openField(page: Page, i: number) {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.getByTestId('parcel-open').nth(i).click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
}

/** Words of the three cards drawn on two lines, and words that pass an edge of their card. A word with its own hyphen or slash may wrap there. */
const broken = (page: Page) => page.getByTestId('parcel-detail').evaluate((box) => {
  const out: string[] = [];
  for (const card of box.querySelectorAll('[data-testid="fieldwork"], [data-testid="parcel-yield"], [data-testid="kaek-card"]')) {
    const b = card.getBoundingClientRect();
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      for (const m of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        const where = `${card.getAttribute('data-testid')} «${m[0]}»`;
        if (new Set(rects.map((r) => Math.round(r.top))).size > 1 && !/[-/]/.test(m[0])) out.push(`split ${where}`);
        if (rects.some((r) => r.right > b.right + 0.5 || r.left < b.left - 0.5)) out.push(`outside ${where}`);
      }
    }
  }
  return out;
});

/** Every Demo field has plantings and timeline lines, read from the phone after the page opens: they sit above the field-work card and push its buttons down by hundreds of px.
 * q-3o: a press that straddles that move makes no click, so the form never opens. Each tap waits until the page is drawn and its button has stopped moving. */
async function drawn(page: Page) {
  await expect(page.getByTestId('detail-planting').first()).toBeVisible();
  await expect(page.getByTestId('timeline-event').first()).toBeVisible();
  await settleLayout(page, 'work-add-irrigate');
}

/** A Demo field may have no field work and no ΚΑΕΚ number, and the yield folds are closed: type two work records, put a ΚΑΕΚ number in, open every fold. */
async function fill(page: Page) {
  await drawn(page);
  const before = await page.getByTestId('work-item').count();
  for (const [i, [kind, fields]] of ([['irrigate', { 'work-minutes': '1200', 'work-m3': '1234,5' }], ['fertilise', { 'work-nform': '20-20-20', 'work-nkg': '12,5' }]] as const).entries()) {
    await tapSettled(page, `work-add-${kind}`);
    for (const [id, v] of Object.entries(fields)) await page.getByTestId(id).fill(v);
    await page.getByTestId('work-save').click();
    await expect(page.getByTestId('work-form')).toHaveCount(0);
    await expect(page.getByTestId('work-item')).toHaveCount(before + i + 1);   // the saved record is drawn (it moves the buttons) before the next tap
  }
  await expect(page.getByTestId('work-item').first()).toBeVisible();
  // the Demo farm is read-only, so a field without a number gets the same element the card draws for a typed one
  await expect(page.getByTestId('kaek-value').or(page.getByTestId('kaek-none'))).toBeVisible();
  await page.getByTestId('kaek-card').evaluate((card) => {
    const none = card.querySelector('[data-testid="kaek-none"]');
    if (!none) return;
    const value = document.createElement('p');
    value.className = 'kaek-num'; value.dataset.testid = 'kaek-value'; value.textContent = '050681726008';
    none.replaceWith(value);
  });
  await page.getByTestId('parcel-detail').evaluate((box) => box.querySelectorAll('[data-testid="parcel-yield"], [data-testid="parcel-yield"] details').forEach((d) => { (d as HTMLDetailsElement).open = true; }));
}

for (const load of ['demo-load', 'demo-season-load'] as const) for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${load}, ${lang}, 200 % text${sun ? ', Daylight mode' : ''}: field work, yield and ΚΑΕΚ cards cut no word or number`, async ({ page }) => {
    test.slow();
    const fields = await openFields(page, lang, load);
    await page.addStyleTag({ content: 'html { font-size: var(--zoom); } html[data-sun] { font-size: calc(var(--zoom) * 1.125); }' });
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    expect(fields, 'the Demo has fields, or this test checks nothing').toBeGreaterThan(0);
    for (let i = 0; i < fields; i++) {
      await openField(page, i);
      await fill(page);
      await page.evaluate(() => document.documentElement.style.setProperty('--zoom', '200%'));
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 667 });
        expect.soft(await broken(page), `field ${i}, ${width} px`).toEqual([]);
      }
      await page.evaluate(() => document.documentElement.style.removeProperty('--zoom'));
      await page.getByTestId('detail-back').click();
    }
  });
}

test('at normal text size the limited texts keep their sizes', async ({ page }) => {
  const fields = await openFields(page, 'el', 'demo-season-load');
  let seen = 0;
  for (let i = 0; i < fields; i++) {
    await openField(page, i);
    await fill(page);
    for (const zoom of ['100%', '112.5%']) for (const width of [320, 375]) {
      await page.evaluate((z) => { document.documentElement.style.fontSize = z; }, zoom);
      await page.setViewportSize({ width, height: 667 });
      // each size with and without the limits of hata-181f: the same, so the limits do nothing here
      const [limited, free] = await page.getByTestId('parcel-detail').evaluate((box) => {
        const read = () => [...box.querySelectorAll('.yield > summary h2, .yield .fold > summary, [data-testid="water-recorded"], [data-testid="yield-unknown"], .kaek-num')].map((el) => getComputedStyle(el).fontSize);
        const limited = read();
        const off = document.createElement('style');
        off.textContent = '.card.yield > summary h2 { font-size:var(--fs-18) !important; } .card.yield .fold > summary, .card.yield [data-testid="water-recorded"], .card.yield [data-testid="yield-unknown"], .kaek-num { font-size:1em !important; }';
        document.head.append(off);
        const free = read();
        off.remove();
        return [limited, free];
      });
      seen += limited.length;
      expect(limited, `field ${i}, ${zoom}, ${width} px`).toEqual(free);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    await page.getByTestId('detail-back').click();
  }
  expect(seen).toBeGreaterThan(0);
});
