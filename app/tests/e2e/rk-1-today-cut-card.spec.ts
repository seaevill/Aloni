import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { setup, spray } from './helpers/farm';

// rk-1 (4b): the cut block's header is the drawing's first card (docs/design/hedef-2026-12-14/img/simera.png): white, green «Κοπή σήμερα» tag, a dark «Λίστα κοπής» button.
// The button keeps the count WITH its unit (never a bare number, hata-67) and counts only free plantings; the rows under the card are unchanged.
// rk-1 (4b-2): the card says who and how much (today's orders), which ordered crops are not sure and why (only from wait / unknown / re-entry data), and has the drawing's two buttons.
const MORNING = '2026-11-16T05:30:00Z';
const lum = (c: string): number => {
  const [r, g, b] = (c.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map((x) => { const v = Number(x) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

async function open(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.clock.setFixedTime(new Date(MORNING));
  await page.goto('/');
}
async function demoSeason(page: Page, width: number): Promise<void> {
  await open(page, width);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
}

const measure = (page: Page) => page.evaluate(() => {
  const card = document.querySelector('[data-testid=cut-head]') as HTMLElement;
  const button = card.querySelector('[data-testid=num-cut]') as HTMLElement;
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height }; };
  const cs = getComputedStyle(card); const bs = getComputedStyle(button); const tag = getComputedStyle(card, '::before');
  const pair = document.querySelector('.today > .pair')!.getBoundingClientRect();
  return {
    card: box(card), bg: cs.backgroundColor, radius: parseFloat(cs.borderTopLeftRadius), pair: { left: pair.left, right: pair.right, bottom: pair.bottom },
    tag: { text: tag.content.match(/^"(.*?)"/)?.[1] ?? '', color: tag.color, bg: tag.backgroundColor, },
    tagBottom: box(card).top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) + parseFloat(tag.height) + parseFloat(tag.paddingTop) + parseFloat(tag.paddingBottom),   // the tag is the first flex item of the card
    button: box(button), fill: { top: box(button).top + parseFloat(bs.borderTopWidth), bottom: box(button).bottom - parseFloat(bs.borderBottomWidth) }, clip: bs.backgroundClip, buttonBg: bs.backgroundColor, buttonFg: bs.color, buttonText: button.innerText.replace(/\s+/g, ' ').trim(),
    heading: card.querySelector('h2')!.textContent, headingBox: box(card.querySelector('h2')!),
    // the note describes the rows under the card (dl-1): inside the card «no waiting period» would read as said about the ordered crates
    note: box(document.querySelector('[data-testid=cut-today] > [data-testid=cut-note]')!), firstRow: box(document.querySelector('[data-testid=cut-today] > .cut-row, [data-testid=cut-today] > details')!),
    title: box(card.querySelector('[data-testid=cut-total]') ?? card.querySelector('.cut-actions')!), record: box(card.querySelector('[data-testid=cut-record]')!), recordBorder: parseFloat(getComputedStyle(card.querySelector('[data-testid=cut-record]')!).borderTopWidth), recordBg: getComputedStyle(card.querySelector('[data-testid=cut-record]')!).backgroundColor,
    listFont: parseFloat(getComputedStyle(card.querySelector('.cut-list')!).fontSize),
    free: document.querySelectorAll('[data-testid=cut-today] > .cut-row').length,
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
  };
});
type M = Awaited<ReturnType<typeof measure>>;

function check(m: M, what: string): void {
  expect(lum(m.bg), `${what}: white card`).toBeGreaterThan(0.9);
  expect(m.radius, `${what}: rounded like the drawing's cards`).toBeGreaterThanOrEqual(16);
  expect(Math.abs(m.card.left - m.pair.left), `${what}: lines up with the two big buttons (left)`).toBeLessThanOrEqual(1);
  expect(Math.abs(m.card.right - m.pair.right), `${what}: lines up with the two big buttons (right)`).toBeLessThanOrEqual(1);
  expect(m.tag.text, `${what}: the green tag`).toBe('Κοπή σήμερα');
  expect(ratio(m.tag.color, m.tag.bg), `${what}: tag contrast`).toBeGreaterThanOrEqual(4.5);
  expect(m.card.top, `${what}: the card does not cover the buttons above`).toBeGreaterThanOrEqual(m.pair.bottom - 1);
  // bekçi RED on #1359: the card had no bottom padding (text and button sat on the edge) and the tag almost touched the text
  expect(m.clip, `${what}: the dark fill stops inside the 56 px target`).toBe('padding-box');
  expect(m.card.bottom - m.fill.bottom, `${what}: space under the button`).toBeGreaterThanOrEqual(8);
  expect(m.fill.top - m.card.top, `${what}: space over the button`).toBeGreaterThanOrEqual(8);
  expect(m.title.top - m.tagBottom, `${what}: space between the tag and the headline`).toBeGreaterThanOrEqual(4);
  expect(m.note.top, `${what}: the note is under the card`).toBeGreaterThanOrEqual(m.card.bottom - 1);
  expect(m.note.bottom, `${what}: and over the rows it speaks about`).toBeLessThanOrEqual(m.firstRow.top + 1);
  expect(m.listFont, `${what}: «Λίστα κοπής» is 16 px (bekçi #1359: it was overridden to 14 px)`).toBe(16);
  expect(m.record.h, `${what}: «Καταγραφή» target`).toBeGreaterThanOrEqual(48 - 0.1);
  expect(m.record.left, `${what}: «Καταγραφή» sits beside «Λίστα κοπής»`).toBeGreaterThanOrEqual(m.button.right);
  expect(m.recordBorder, `${what}: «Καταγραφή» is outlined`).toBeGreaterThanOrEqual(1);
  expect(lum(m.recordBg), `${what}: «Καταγραφή» is not filled dark`).toBeGreaterThan(0.5);
  expect(m.heading, `${what}: the heading is still there for a screen reader`).toBe('Για κοπή σήμερα');
  expect(m.headingBox.h, `${what}: and is not drawn a second time under the tag`).toBeLessThanOrEqual(2);
  expect(lum(m.buttonBg), `${what}: dark button`).toBeLessThan(0.1);
  expect(ratio(m.buttonFg, m.buttonBg), `${what}: button contrast`).toBeGreaterThanOrEqual(4.5);
  expect(m.button.h, `${what}: button target`).toBeGreaterThanOrEqual(56 - 0.1);
  expect(m.button.right, `${what}: the button is inside the card`).toBeLessThanOrEqual(m.card.right);
  expect(m.buttonText, `${what}: the number always has its unit, then the approved label`).toBe(`${m.free} ${m.free === 1 ? 'φύτευση' : 'φυτεύσεις'} Λίστα κοπής`);
  expect(m.sw, `${what}: no sideways scroll`).toBeLessThanOrEqual(m.cw);
}

for (const width of [320, 375, 430]) {
  test(`Σήμερα cut card on the season Demo at ${width} px`, async ({ page }) => {
    await demoSeason(page, width);
    const m = await measure(page);
    expect(m.free, 'the Demo has free plantings').toBeGreaterThan(0);
    check(m, `Demo ${width}`);
    if (process.env.RK1_SHOTS) await page.screenshot({ path: `${process.env.RK1_SHOTS}/rk-1e-cut-card-${width}.png` });
    await page.getByTestId('num-cut').click();
    await expect(page.getByTestId('sheet-close').first()).toBeVisible();
  });
}

test('Σήμερα cut card on a REAL farm (no Demo): the held planting is not counted and gets no «ready» number', async ({ page }) => {
  await open(page, 375);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  await expect(page.getByTestId('demo-banner')).toHaveCount(0);
  await expect(page.getByTestId('cut-today')).toBeVisible();
  const m = await measure(page);
  check(m, 'real farm');
  const lines = await page.getByTestId('cut-line').count();
  expect(lines, 'the sprayed planting has a row').toBeGreaterThan(m.free);   // escape attempt: a button that counted every row would show this bigger number
});

test('Σήμερα cut card in Daylight (Sun) mode at 375 px keeps the same space around its content', async ({ page }) => {
  await demoSeason(page, 375);
  await page.evaluate(() => document.documentElement.setAttribute('data-sun', ''));
  const m = await measure(page);
  expect(m.card.bottom - m.fill.bottom).toBeGreaterThanOrEqual(8);
    expect(m.title.top - m.tagBottom).toBeGreaterThanOrEqual(4);
});

test('escape attempt: a card without bottom padding fails the check of this spec', async ({ page }) => {
  await demoSeason(page, 375);
  await page.addStyleTag({ content: '.today .cut-card { padding-bottom:0 !important; }' });
  const m = await measure(page);
  expect(() => check(m, 'mutated')).toThrow(/space under/);
});

test('escape attempt: a button painted in the card colour fails the check of this spec', async ({ page }) => {
  await demoSeason(page, 375);
  await page.addStyleTag({ content: '.today .cut-card .cut-count { background-color:#fff !important; }' });
  const m = await measure(page);
  expect(() => check(m, 'mutated')).toThrow(/dark button/);
});

const card = (page: Page) => page.getByTestId('cut-head');

test('season Demo: the card says today\'s customers and crates, and which ordered crop is not sure and why', async ({ page }) => {
  await demoSeason(page, 375);
  await expect(card(page).getByTestId('cut-clients')).toHaveText('6 πελάτες');
  await expect(card(page).getByTestId('cut-total')).toHaveText(/^\d+[¼½¾]? κλούβες$/);
  const unsure = card(page).getByTestId('cut-unsure');
  await expect(unsure).toContainText(/Ρόκα \d+[¼½¾]? όχι σίγουρα: /);
  await expect(unsure).toContainText(/Λείπει αναμονή|Επανείσοδος|αναμονή έως/);
  await expect(unsure).toContainText('Ενημερώστε τον πελάτη πριν την κοπή.');
  await expect(unsure).toHaveAttribute('data-fab-keep', /.*/);
  await expect(card(page), 'the number from free fields is not defined yet (Bora)').not.toContainText('ελεύθερα χωράφια');
});

test('«Καταγραφή» on the card opens the harvest form', async ({ page }) => {
  await demoSeason(page, 320);
  await card(page).getByRole('button', { name: 'Καταγραφή συγκομιδής' }).click();
  await expect(page.getByTestId('harvest-save')).toBeVisible();
});

test('escape attempt: with no order list the card invents no customers, no crates and no «not sure» sentence', async ({ page }) => {
  await open(page, 375);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  await expect(card(page)).toBeVisible();
  await expect(page.getByTestId('tomorrow-noimport')).toBeVisible();   // control: the order list was read and there is none
  for (const id of ['cut-clients', 'cut-total', 'cut-unsure']) await expect(card(page).getByTestId(id)).toHaveCount(0);
});
