import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { setup, spray } from './helpers/farm';

// rk-1 (4b): the cut block's header is the drawing's first card (docs/design/hedef-2026-12-14/img/simera.png): white, green «Κοπή σήμερα» tag, a dark «Λίστα κοπής» button.
// The button keeps the count WITH its unit (never a bare number, hata-67) and counts only free plantings; the rows under the card are unchanged.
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
    tag: { text: tag.content.match(/^"(.*?)"/)?.[1] ?? '', upper: tag.textTransform, color: tag.color, bg: tag.backgroundColor, top: box(card).top + parseFloat(tag.top) },
    button: box(button), buttonBg: bs.backgroundColor, buttonFg: bs.color, buttonText: button.innerText.replace(/\s+/g, ' ').trim(),
    title: box(card.querySelector('h2')!),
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
  expect(m.tag.upper, `${what}: drawn in capitals as in the drawing`).toBe('uppercase');
  expect(ratio(m.tag.color, m.tag.bg), `${what}: tag contrast`).toBeGreaterThanOrEqual(4.5);
  expect(m.tag.top, `${what}: the tag does not cover the buttons above`).toBeGreaterThanOrEqual(m.pair.bottom - 1);
  expect(m.title.top, `${what}: the tag ends above the title`).toBeGreaterThan(m.tag.top + 14);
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

test('escape attempt: a button painted in the card colour fails the check of this spec', async ({ page }) => {
  await demoSeason(page, 375);
  await page.addStyleTag({ content: '.today .cut-card .cut-count { background:#fff !important; }' });
  const m = await measure(page);
  expect(() => check(m, 'mutated')).toThrow(/dark button/);
});
