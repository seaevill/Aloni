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

    // rk-1 (Bora's product-recovery order, 2026-12-13): the dv-38a weather card (four tiles + five days) is now ONE line: today's range, wind with gusts, rain. The five days, the humidity and the hourly view are in the weather sheet (weather-sheet.spec.ts).
    test('the weather is ONE line with an icon, today\'s range, wind with gusts and rain; the five days are one tap away in the sheet', async ({ page }) => {
      await seasonToday(page);
      const line = page.getByTestId('weather-open');
      await expect(line.locator('svg[data-icon="thermometer"]'), 'the line has a drawn icon').toHaveCount(1);
      await expect(page.getByTestId('wx-now-temp')).toContainText('°C');
      const parts = await page.getByTestId('wx-now-line').locator('span').allInnerTexts();
      expect(parts.length, 'range · wind · rain').toBe(3);
      expect(parts[1], 'the wind part names the gusts').toMatch(/km\/h/);
      expect(parts[1]).toContain('Ριπές');
      const geo = await page.evaluate(() => {
        const l = document.querySelector('[data-testid=weather-open]') as HTMLElement;
        const r = l.getBoundingClientRect();
        return { h: r.height, line: parseFloat(getComputedStyle(l).lineHeight), page: document.documentElement.scrollWidth, over: l.scrollWidth - l.clientWidth };
      });
      expect(geo.h, 'one line of values (48 px) at 375 px; at 320 px the values may take a second line').toBeLessThanOrEqual(width >= 375 ? 56 : 80);
      expect(geo.over, 'nothing runs out of the line').toBeLessThanOrEqual(0);
      expect(geo.page, 'no sideways scroll').toBeLessThanOrEqual(width);
      await expect(page.getByTestId('wx-tile'), 'the four tiles are gone from Σήμερα').toHaveCount(0);
      await expect(page.getByTestId('wx-day'), 'the five days are gone from Σήμερα').toHaveCount(0);
      await line.click();
      await expect(page.getByTestId('sheet-weather')).toBeVisible();
      await expect(page.getByTestId('sheet-weather').locator('[data-testid="ds-weather"] tr'), 'the sheet carries the five days').toHaveCount(5);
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

test('escape attempt: a missing weather value says «—», never 0, on the weather line', async ({ page }) => {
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
  const parts = page.getByTestId('wx-now-line').locator('span');
  await expect(parts).toHaveCount(3);
  await expect(parts.nth(0)).toContainText('3–11');
  for (const i of [1, 2]) {
    const v = ((await parts.nth(i).innerText()) ?? '').trim();
    expect(v, `part ${i} shows the dash`).toBe('—');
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
