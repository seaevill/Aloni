import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { goTab } from './helpers/tabs';

// hata-187: the undo toast of a removed field-work record read like a command («Διαγραφή: …»), and at 112.5–200 % text the word «Αναίρεση» reached past its own button.
test.use({ viewport: { width: 375, height: 800 }, serviceWorkers: 'block' });

const SIZES = [100, 125, 150, 175, 200];
const WIDTHS = [320, 375, 430];

async function removeOne(page: Page, lang: string): Promise<void> {
  await iphone(page);
  await setup(page, true);                                         // the helper picks by Greek names: the language is switched afterwards
  await page.evaluate((l) => localStorage.setItem('lang', l), lang);
  await page.reload();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('fieldwork');
  await card.getByTestId('work-add-fertilise').click();
  await card.getByTestId('work-nform').fill('ουρία');
  await card.getByTestId('work-save').click();
  await expect(card.getByTestId('work-item')).toHaveCount(1);
  await card.getByTestId('work-remove').click();
}

for (const [lang, said] of [['el', 'Διαγράφηκε.'], ['tr', 'Silindi.'], ['en', 'Deleted.']] as const) {
  test(`${lang}: the toast says the record WAS removed, and the undo button holds its word at 100–200 % text`, async ({ page }) => {
    await removeOne(page, lang);
    const toast = page.getByTestId('toast');
    await expect(toast.locator('span').first()).toHaveText(said);
    await toast.getByRole('button').focus();                       // stops the 5 s timer while the sizes are walked
    const bad: string[] = [];
    for (const sun of [false, true]) for (const width of WIDTHS) for (const size of SIZES) {
      await page.setViewportSize({ width, height: 800 });
      bad.push(...await page.evaluate(([p, s, w]) => {
        const html = document.documentElement;
        if (s) html.dataset.sun = ''; else delete html.dataset.sun;
        html.style.fontSize = `${s ? (p as number) * 1.125 : p}%`;
        const at = `${w}px ${p}%${s ? ' sun' : ''}`;
        const btn = document.querySelector<HTMLElement>('.toast .btn')!;
        const bar = document.querySelector('.toast')!.getBoundingClientRect();
        const box = btn.getBoundingClientRect();
        const out: string[] = [];
        if (btn.scrollWidth > btn.clientWidth) out.push(`${at}: word past the button by ${btn.scrollWidth - btn.clientWidth}`);
        if (box.right > bar.right + 0.5 || box.left < bar.left - 0.5) out.push(`${at}: button past the toast`);
        if (bar.right > innerWidth + 0.5 || bar.left < -0.5) out.push(`${at}: toast past the screen`);
        if (document.querySelector('.toast')!.scrollWidth > document.querySelector('.toast')!.clientWidth) out.push(`${at}: something past the toast`);
        const said = document.querySelector('.toast > span')!.getBoundingClientRect();
        // a wider button at normal size makes the sentence taller, and a taller toast covers the page's own buttons
        if (p === 100 && !s && (box.width < 96 || box.width > 104)) out.push(`${at}: the button is ${Math.round(box.width)} px at normal text`);
        if (p === 100 && !s && box.top >= said.bottom) out.push(`${at}: at normal text the button left the sentence's row`);
        return out;
      }, [size, sun, width] as const));
    }
    expect(bad).toEqual([]);
  });
}
