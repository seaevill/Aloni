import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { openSettings } from './helpers/tabs';

// hata-181h (5), Σήμερα at large text: on a 320 px phone in Daylight mode at 200 % the temperatures of two of the five weather days ran into each other («…15°5–15…»).
const WIDTHS = [320, 330, 338, 340, 375, 390, 440];
const SIZES = [125, 150, 175, 200];
// made-up weeks (temperature, rain) written over the Demo's five days: the real ones can be wider than the Demo's
const NB = '\u00a0';
const mm = (v: string): string => `${v}${NB}mm`;
const WEEKS: Record<string, ReadonlyArray<readonly [string, string]>> = {
  rainy: [['3–17', mm('12,5')], ['2–16', mm('6,5')], ['1–16', mm('25,5')], ['0,5–15', mm('12,5')], ['5–15', mm('6,5')]],
  decimal: [['10,5–15,5', ''], ['0,5–15', ''], ['12,5–24,5', ''], ['5–15', ''], ['-2,5–8', mm('6,5')]],
  unknown: [['—', '—'], ['14–22', ''], ['—', '—'], ['—', '—'], ['0,5–15', mm('6,5')]],
  negative: [['-12,5–-2,5', mm('12,5')], ['-10,5–-1', ''], ['-3–4', mm('0,5')], ['-2–6', ''], ['-5–2', mm('25,5')]],
};
const write = (page: Page, week: string) => page.getByTestId('wx-day').evaluateAll((days, w) => days.forEach((day, i) => {
  const [temp, rain] = w[i]!;
  day.querySelector('.t')!.textContent = temp === '—' ? temp : `${temp}°`;
  day.querySelector('.r')!.textContent = rain;
}), WEEKS[week]!);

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
  test(`${lang}: temperatures and rain of the five weather days never touch at large text`, async ({ page }) => {
    test.setTimeout(180_000);
    await fixClock(page);   // the season Demo's five days then hold «0,5–15°», the widest temperature the Demo has
    await page.setViewportSize({ width: 375, height: 800 });
    await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('wx-day')).toHaveCount(5);
    const lines = () => page.getByTestId('wx-day').evaluateAll((days) => new Set(days.map((d) => Math.round(d.getBoundingClientRect().top))).size);
    for (const week of ['demo', ...Object.keys(WEEKS)]) {
      if (week !== 'demo') await write(page, week);
      let narrowSeen = 0;
      for (const sun of [false, true]) for (const size of SIZES) for (const width of WIDTHS) {
        await resize(page, width, size, sun);
        const where = `${lang}, ${week} week${sun ? ', Daylight' : ''}, ${size} %, ${width} px`;
        // the made-up weeks are wider than the Demo's: on a WIDE card they can still touch, as on main (not changed here), so they are judged on the narrow card only
        const narrow = await page.getByTestId('wx-day').first().evaluate((d) => getComputedStyle(d).maxWidth !== 'none');
        if (narrow) narrowSeen++;
        if (narrow || week === 'demo') expect.soft(await broken(page), where).toEqual([]);
        // the Demo week keeps its two lines: a day is moved down only when three do not fit
        if (week === 'demo') expect.soft(await lines(), where).toBeLessThanOrEqual(2);
      }
      expect(narrowSeen, `${week}: the narrow card was looked at`).toBeGreaterThan(0);
    }
    // at normal and one step larger text the narrow-card layout does not apply: the row is what it was
    for (const sun of [false, true]) for (const size of [100, 112.5]) {
      await resize(page, 320, size, sun);
      await expect(page.getByTestId('wx-day').first()).toHaveCSS('max-width', 'none');
    }
  });
}
