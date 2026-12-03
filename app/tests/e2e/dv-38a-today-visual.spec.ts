import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-38a (Bora, 2026-12-01: «Aslında bu. tasarım çok güzel modern ve şık duruyor»): Σήμερα takes the mockup's richness. The weather card is four tiles (icon, value, caption) and ONE row of five days;
// every Κοπή row starts with the crop's drawing and its status chip with a drawn icon. Visual only: the same values, the same states.
for (const width of [320, 375]) {
  test.describe(`${width} px`, () => {
    test.use({ viewport: { width, height: 812 } });

    test('the weather card is four tiles with an icon and a value, and the five days sit on ONE row that never wraps', async ({ page }) => {
      await seasonToday(page);
      const tiles = page.getByTestId('wx-tile');
      await expect(tiles).toHaveCount(4);
      for (let i = 0; i < 4; i += 1) {
        await expect(tiles.nth(i).locator('svg[data-icon]'), `tile ${i} has a drawn icon`).toHaveCount(1);
        await expect(tiles.nth(i).getByTestId('wx-tile-value'), `tile ${i} has a value`).not.toHaveText('');
      }
      expect(await tiles.evaluateAll((els) => els.map((e) => e.querySelector('svg')!.getAttribute('data-icon')))).toEqual(['thermometer', 'wind', 'drop', 'rain']);
      await expect(page.getByTestId('wx-day')).toHaveCount(5);
      const geo = await page.evaluate(() => {
        const days = Array.from(document.querySelectorAll('[data-testid=wx-day]')) as HTMLElement[];
        const card = document.querySelector('[data-testid=weather-strip]')!.getBoundingClientRect();
        return {
          tops: days.map((d) => Math.round(d.getBoundingClientRect().top)),
          overflow: days.map((d) => d.scrollWidth - d.clientWidth),
          lines: days.flatMap((d) => Array.from(d.querySelectorAll('span')).filter((s) => (s.textContent ?? '').trim() !== '').map((s) => Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)))),
          outside: days.filter((d) => d.getBoundingClientRect().left < card.left - 1 || d.getBoundingClientRect().right > card.right + 1).length,
          page: document.documentElement.scrollWidth,
          tileOverflow: Array.from(document.querySelectorAll('[data-testid=wx-tile]')).map((t) => t.scrollWidth - t.clientWidth),
        };
      });
      expect(new Set(geo.tops).size, `the five days share one top: ${geo.tops.join(',')}`).toBe(1);
      expect(geo.overflow.every((o) => o <= 0), `no day cell overflows: ${geo.overflow.join(',')}`).toBe(true);
      expect(geo.lines.every((n) => n === 1), `every day text is ONE line: ${geo.lines.join(',')}`).toBe(true);
      expect(geo.outside).toBe(0);
      expect(geo.tileOverflow.every((o) => o <= 0), `no tile overflows: ${geo.tileOverflow.join(',')}`).toBe(true);
      expect(geo.page, 'no sideways scroll').toBeLessThanOrEqual(width);
    });

    test('every Κοπή row starts with the crop drawing (32 px) and carries its status chip with a drawn icon', async ({ page }) => {
      await seasonToday(page);
      await page.getByTestId('today-held').click();   // the held rows sit behind one count row
      const rows = page.getByTestId('cut');
      const n = await rows.count();
      expect(n).toBeGreaterThan(2);
      const tones = new Set<string>();
      for (let i = 0; i < n; i += 1) {
        const row = rows.nth(i);
        const art = row.locator('svg.ds-crop');
        await expect(art, `row ${i} has a crop drawing`).toHaveCount(1);
        const box = (await art.boundingBox())!;
        expect(Math.round(box.width), 'the drawing is 32 px').toBe(32);
        const rowBox = (await row.boundingBox())!;
        expect(box.x - rowBox.x, 'the drawing is at the start of the row').toBeLessThan(24);
        const chip = row.getByTestId('cut-line').locator('.ds-chip');
        await expect(chip, `row ${i} has a status chip`).toHaveCount(1);
        await expect(chip.locator('svg[data-icon]')).toHaveCount(1);
        const tone = (await chip.getAttribute('data-tone'))!;
        const state = (await row.getAttribute('data-state'))!;
        expect(tone, `state ${state} keeps its tone`).toBe({ free: 'ready', from: 'hold', unknown: 'unknown' }[state]);
        tones.add(tone);
      }
      expect(tones.size, 'the Demo shows more than one state').toBeGreaterThan(1);
    });
  });
}

test('escape attempt: a missing weather value says «—», never 0, in its tile', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.evaluate(() => new Promise<void>((done) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => {
      const tx = r.result.transaction(['parcels', 'weather'], 'readwrite');
      tx.objectStore('parcels').getAll().onsuccess = (e) => {
        const p = (e.target as IDBRequest<Array<{ id: string; farm_id: string }>>).result[0]!;
        const days = [0, 1, 2].map((i) => ({ date: new Date(Date.now() + i * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Athens' }), tmin: 3, tmax: 11, model: 'metno', issued_at: new Date(Date.now() - 3_600_000).toISOString() }));
        tx.objectStore('weather').put({ id: p.id, farm_id: p.farm_id, parcel_id: p.id, days });
      };
      tx.oncomplete = () => done();
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const tiles = page.getByTestId('wx-tile');
  await expect(tiles).toHaveCount(4);
  await expect(tiles.nth(0).getByTestId('wx-tile-value')).toContainText('3–11');
  for (const i of [1, 2, 3]) {
    const v = ((await tiles.nth(i).getByTestId('wx-tile-value').innerText()) ?? '').trim();
    expect(v, `tile ${i} shows the dash`).toBe('—');
  }
  await expect(page.getByTestId('weather-open'), 'the entry to the weather sheet stays').toBeVisible();
});

async function seasonToday(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
}
