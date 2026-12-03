import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-4: on the four tabs (and Άλλα) with the full-season Demo, no visible text is smaller than 14 px or heavier than 700, every size is a step of the scale, and the page really uses the system font.
const SCALE = [34, 28, 20, 17, 16, 14];

async function scan(page: Page): Promise<{ small: string[]; heavy: string[]; off: string[]; font: string }> {
  return page.evaluate((scale) => {
    const out = { small: [] as string[], heavy: [] as string[], off: [] as string[], font: getComputedStyle(document.body).fontFamily };
    const seen = new Set<string>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || !(n.textContent ?? '').trim()) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue;
      const size = parseFloat(cs.fontSize); const weight = Number(cs.fontWeight);
      const label = `${el.tagName.toLowerCase()}${el.getAttribute('data-testid') ? `[${el.getAttribute('data-testid')}]` : ''} ${size}px/${weight}`;
      if (seen.has(label)) continue;
      seen.add(label);
      if (size < 14) out.small.push(label);
      if (weight > 700) out.heavy.push(label);
      if (!scale.includes(Math.round(size))) out.off.push(label);
    }
    return out;
  }, SCALE);
}

test('no text below 14 px or above weight 700, every size on the scale, system font (full-season Demo, 375 px)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  for (const tab of ['today', 'crops', 'parcels', 'stock', 'more']) {
    await goTab(page, tab);
    await page.waitForTimeout(400);
    const got = await scan(page);
    expect(got.small, `${tab}: below 14 px`).toEqual([]);
    expect(got.heavy, `${tab}: heavier than 700`).toEqual([]);
    expect(got.off, `${tab}: size not on the scale 34 · 28 · 20 · 17 · 16 · 14`).toEqual([]);
    expect(got.font, tab).not.toMatch(/Commissioner/);
    expect(got.font.startsWith('-apple-system')).toBe(true);
  }
});

test('escape attempt: the scan does catch a 12 px, a 800-weight and an off-scale text', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.evaluate(() => { for (const [i, st] of ['font-size:12px', 'font-weight:800', 'font-size:19px'].entries()) { const s = document.createElement('p'); s.textContent = `probe ${i}`; s.setAttribute('style', st); document.body.appendChild(s); } });
  const got = await scan(page);
  expect(got.small.some((l) => l.startsWith('p 12px'))).toBe(true);
  expect(got.heavy.some((l) => l.endsWith('/800'))).toBe(true);
  expect(got.off.some((l) => l.startsWith('p 19px'))).toBe(true);
});
