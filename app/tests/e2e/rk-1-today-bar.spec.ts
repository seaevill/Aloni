import { expect, test } from '@playwright/test';
import { goTab, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// rk-1 (4d-1), bekçi RED on #1428: a longer word in the bar («Καλημέρα») put the bell and share on a second row for good (52 → 88 px on a 320 px phone, 68 → 128 px at 200 % text).
// The bar of Σήμερα must be exactly as tall as with the tab's own word as its title, in every size: this measures the BAR, not the title's lines.
const LANGS = [['EL', 'Σήμερα'], ['TR', 'Bugün'], ['EN', 'Today']] as const;

for (const [lang, word] of LANGS) {
  test(`${lang}: the bar of Σήμερα is no taller than with «${word}», 320–430 px, 100–200 % text, normal and Daylight, top and scrolled`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 375, height: 667 });
    await page.clock.setFixedTime(new Date('2026-11-16T05:30:00Z'));
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await goTab(page, 'more');
    await page.getByRole('button', { name: lang, exact: true }).click();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('rei-line').first()).toBeVisible();
    const style = await page.addStyleTag({ content: '/* zoom */' });
    const bad: string[] = [];
    for (const zoom of [100, 125, 150, 200]) {
      await style.evaluate((s, z) => { s.textContent = `html { font-size:${z}% !important } html[data-sun] { font-size:${z * 1.125}% !important }`; }, zoom);
      for (const sun of [false, true]) {
        await page.evaluate((s) => { document.documentElement.toggleAttribute('data-sun', s); }, sun);
        for (const width of [320, 340, 360, 375, 390, 430]) {
          await page.setViewportSize({ width, height: 667 });
          for (const y of [0, 600]) {
            await page.evaluate((top) => window.scrollTo(0, top), y);
            await expect(page.getByTestId('appbar')).toHaveAttribute('data-line', y === 0 ? 'no' : 'yes');
            const [now, reference] = await page.evaluate((w) => {
              const bar = document.querySelector<HTMLElement>('[data-testid=appbar]')!; const text = bar.querySelector('h1')!.firstChild as Text;
              const read = () => Math.round(bar.getBoundingClientRect().height);
              const own = text.data; const a = read(); text.data = w; const b = read(); text.data = own;
              return [a, b];
            }, word);
            if (now !== reference) bad.push(`${zoom} %${sun ? ' Daylight' : ''} ${width} px scroll ${y}: ${now} instead of ${reference}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });
}
