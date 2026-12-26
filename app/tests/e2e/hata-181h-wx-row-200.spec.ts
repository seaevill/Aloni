import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { openSettings } from './helpers/tabs';

// hata-181h (5), Σήμερα at large text: on a 320 px phone in Daylight mode at 200 % the temperatures of two of the five weather days ran into each other («…15°5–15…»).
const WIDTHS = [320, 330, 338, 340, 375, 390, 440];
const SIZES = [125, 150, 175, 200];

const resize = async (page: Page, width: number, size: number, sun: boolean): Promise<void> => {
  await page.setViewportSize({ width, height: 800 });
  await page.evaluate(([s, sn]) => { document.documentElement.toggleAttribute('data-sun', sn as boolean); document.documentElement.style.fontSize = `${(s as number) * (sn ? 1.125 : 1)}%`; }, [size, sun] as const);
};

/** Temperature and rain texts of different days that touch (less than 2 px apart) or leave the card. */
const broken = (page: Page) => page.getByTestId('weather-strip').evaluate((card) => {
  const out: string[] = [];
  const edge = card.getBoundingClientRect();
  const texts = [...card.querySelectorAll('[data-testid="wx-day"]')].map((day) => [...day.querySelectorAll('.t, .r')].flatMap((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].filter((r) => r.width > 0.5).map((r) => ({ r, s: el.textContent ?? '' }));
  }));
  texts.forEach((day, i) => day.forEach((a) => {
    if (a.r.left < edge.left - 0.5 || a.r.right > edge.right + 0.5) out.push(`outside «${a.s}»`);
    for (const b of texts.slice(i + 1).flat()) {
      if (a.r.top < b.r.bottom - 2 && b.r.top < a.r.bottom - 2 && Math.max(b.r.left - a.r.right, a.r.left - b.r.right) < 2) out.push(`«${a.s}» touches «${b.s}»`);
    }
  }));
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page slides sideways');
  return out;
});

for (const lang of ['el', 'tr', 'en', 'hi']) {
  test(`${lang}: the temperatures of the five weather days never touch at large text`, async ({ page }) => {
    test.setTimeout(180_000);
    await fixClock(page);   // the season Demo's five days then hold «0,5–15°», the widest temperature the Demo has
    await page.setViewportSize({ width: 375, height: 800 });
    await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('wx-day')).toHaveCount(5);
    for (const sun of [false, true]) for (const size of SIZES) for (const width of WIDTHS) {
      await resize(page, width, size, sun);
      expect.soft(await broken(page), `${lang}${sun ? ', Daylight' : ''}, ${size} %, ${width} px`).toEqual([]);
    }
    // a colder week has wider temperatures than the Demo: the days wrap by their own width, not by a guessed one
    await page.getByTestId('wx-temp').evaluateAll((all) => all.forEach((t) => { (t.firstChild as Text).data = '-12,5–-2,5'; }));
    for (const size of SIZES) for (const width of WIDTHS) {
      await resize(page, width, size, true);
      expect.soft(await broken(page), `${lang}, cold week, Daylight, ${size} %, ${width} px`).toEqual([]);
    }
    // at normal and one step larger text the narrow-card layout does not apply: the row is what it was
    for (const sun of [false, true]) for (const size of [100, 112.5]) {
      await resize(page, 320, size, sun);
      await expect(page.getByTestId('wx-day').first()).toHaveCSS('flex-basis', '0px');
    }
  });
}
