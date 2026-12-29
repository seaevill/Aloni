import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { installClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openSettings, openWorkerView } from './helpers/tabs';

// hata-187c (bekçi #1439): the side padding #1439 gave «Αναίρεση» made EVERY undo toast taller in Daylight text at 320 px (88 → 125 px), and at 200 % text a toast covered half the page.
test.use({ serviceWorkers: 'block' });

const words = (lang: string, key: string) => (JSON.parse(readFileSync(new URL(`../../src/i18n/${lang}.json`, import.meta.url), 'utf8')) as Record<string, string>)[key];
/** The toast as it was before #1439, put back over today's page: the reference for «not taller than before». */
const BEFORE_1439 = '.toast{flex-wrap:nowrap!important}.toast>span{flex:0 1 auto!important;font-size:inherit!important}.toast .btn{min-width:var(--btn-min-w)!important;margin:0!important;padding:0 var(--sp-16)!important;flex-direction:row!important;gap:var(--sp-8)!important;font-size:var(--fs-row)!important}.toast .btn::before{content:none!important}';
/** Height budget at 200 % text (225 % with Daylight) on a 667 px screen: one sentence takes at most 200 px (30 %), a sentence with the «where it was saved» line at most 280 px (42 %). */
const BUDGET_200 = 200;
const BUDGET_200_WHERE = 280;
const SENTENCES = [['planting.archived'], ['product.archived'], ['workers.archived'], ['planting.saved', 'worker.queued']] as const;

/** Any real toast, held open by the focus; its words are then swapped for the ones being measured. */
async function ownerToast(page: Page): Promise<void> {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();   // the Demo
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await openSettings(page);
  await page.getByRole('button', { name: words('el', 'more.removeDemo') }).click();
  await page.getByTestId('toast').getByRole('button').focus();
}

async function write(page: Page, lang: string, keys: readonly string[]): Promise<void> {
  const [text, where] = keys.map((k) => words(lang, k));
  await page.evaluate(([l, t, w]) => {
    document.documentElement.lang = l!;
    const span = document.querySelector('.toast > span')!;
    span.textContent = t!;
    if (w) { const small = document.createElement('small'); small.className = 'toast-where'; small.textContent = w; span.append(small); }
  }, [lang, text, where ?? ''] as const);
}

async function size(page: Page, width: number, percent: number, sun: boolean): Promise<void> {
  await page.setViewportSize({ width, height: 667 });
  await page.evaluate(([p, s]) => {
    const html = document.documentElement;
    if (s) html.dataset.sun = ''; else delete html.dataset.sun;
    html.style.fontSize = `${s ? (p as number) * 1.125 : p}%`;
  }, [percent, sun] as const);
}

const measure = (page: Page) => page.evaluate(() => {
  const toast = document.querySelector<HTMLElement>('.toast')!;
  const btn = toast.querySelector<HTMLElement>('.btn')!;
  const bar = toast.getBoundingClientRect(), box = btn.getBoundingClientRect();
  const past: string[] = [];
  if (btn.scrollWidth > btn.clientWidth) past.push(`word past the button by ${btn.scrollWidth - btn.clientWidth}`);
  if (box.right > bar.right + 0.5 || box.left < bar.left - 0.5) past.push('button past the toast');
  if (bar.right > innerWidth + 0.5 || bar.left < -0.5) past.push('toast past the screen');
  if (toast.scrollWidth > toast.clientWidth) past.push('something past the toast');
  return { height: Math.round(bar.height), past };
});

async function beforeHeight(page: Page): Promise<number> {
  const style = await page.addStyleTag({ content: BEFORE_1439 });
  const { height } = await measure(page);
  await style.evaluate((e) => (e as Element).remove());
  return height;
}

for (const lang of ['el', 'tr', 'en'] as const) {
  test(`${lang}: owner toasts are no taller than before #1439 at 100 % and Daylight text, nothing spills at 125–200 %, and 200 % stays in the budget`, async ({ page }) => {
    test.setTimeout(90_000);
    await ownerToast(page);
    const bad: string[] = [];
    for (const keys of SENTENCES) {
      await write(page, lang, keys);
      for (const width of [320, 375]) for (const sun of [false, true]) for (const percent of [100, 125, 150, 175, 200]) {
        await size(page, width, percent, sun);
        const at = `${keys[0]} ${width}px ${percent}%${sun ? ' sun' : ''}`;
        const now = await measure(page);
        bad.push(...now.past.map((p) => `${at}: ${p}`));
        if (percent === 100) { const was = await beforeHeight(page); if (now.height > was) bad.push(`${at}: ${now.height} px tall, ${was} px before #1439`); }
        const budget = keys.length > 1 ? BUDGET_200_WHERE : BUDGET_200;
        if (percent === 200 && now.height > budget) bad.push(`${at}: ${now.height} px tall, the budget is ${budget}`);
      }
    }
    expect(bad).toEqual([]);
  });
}

for (const lang of ['el', 'hi'] as const) {
  test(`${lang}: the worker's toast keeps «Αναίρεση» inside at 100–200 % text and stays in the 200 % budget`, async ({ page }) => {
    await installClock(page);                                                 // the held action has a 10 s timer of its own
    await iphone(page);
    await page.getByTestId('empty-state').locator('button').nth(1).click();
    await expect(page.getByTestId('today-counts')).toBeVisible();
    await page.locator('nav.tabs [data-tab="more"]').click();
    await openWorkerView(page);
    await page.getByTestId('worker-job').first().getByTestId('job-skip').click();
    await page.getByTestId('skip-rain').click();
    await expect(page.getByTestId('toast')).toBeVisible();
    await write(page, lang, ['worker.committed']);
    const bad: string[] = [];
    for (const width of [320, 375]) for (const sun of [false, true]) for (const percent of [100, 125, 150, 175, 200]) {
      await size(page, width, percent, sun);
      const at = `${width}px ${percent}%${sun ? ' sun' : ''}`;
      const now = await measure(page);
      bad.push(...now.past.map((p) => `${at}: ${p}`));
      if (percent === 200 && now.height > BUDGET_200) bad.push(`${at}: ${now.height} px tall, the budget is ${BUDGET_200}`);
    }
    expect(bad).toEqual([]);
  });
}
