import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { setup, spray } from './helpers/farm';

// rk-1 (c): the conditions of Σήμερα are separate white cards on the light page (4c: the re-entry, wait and register cards follow the cut card) (docs/design/hedef-2026-12-14/img/simera.png): one per re-entry line, one for the unknown wait, one for the register line.
// Measured twice: on the season Demo and on a REAL farm (no Demo, a signed spray written by the test), at 320 / 375 / 430 px. Gaps are measured from the card BOXES (div / button), never from the inline text inside them.
// No new wording: a card's tag repeats a word its own sentence already has (asserted below), every safety sentence is still on screen in full.
const MORNING = '2026-11-16T05:30:00Z';
const lum = (c: string): number => {
  const [r, g, b] = (c.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map((x) => { const v = Number(x) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

async function demoSeason(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.clock.setFixedTime(new Date(MORNING));
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('weather-strip')).toBeVisible();
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
  await expect(page.getByTestId('urgent')).toBeVisible();
}

async function realFarm(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.clock.setFixedTime(new Date(MORNING));
  await page.goto('/');
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  await expect(page.getByTestId('demo-banner')).toHaveCount(0);   // the real farm: never the Demo (safety rule 4)
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
  await expect(page.getByTestId('urgent')).toBeVisible();
}

/** Everything is read from boxes: each card is the box that carries data-testid / class, its tag and its sentence are children inside it. */
const measure = (page: Page) => page.evaluate(() => {
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, right: r.right, h: r.height }; };
  const bgOf = (e: Element): string => { for (let n: Element | null = e; n; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor; if (b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; } return 'rgb(255, 255, 255)'; };
  // rk-1 (4c): the weather prompt stays under the dark block; the other cards are their own list under the cut card
  const cards = [...document.querySelectorAll('[data-testid=conditions] > .wx-card:not(.full), [data-testid=today-cards] :is(.rei-today .cond-line, .urgent-line, .today-register)')] as HTMLElement[];
  const page_ = getComputedStyle(document.body).backgroundColor;
  const pair = document.querySelector('.today .pair')!.getBoundingClientRect();
  const rows = cards.map((c) => {
    const ps = getComputedStyle(c, '::before'); const word = ps.content.match(/^"(.*?)"/)?.[1] ?? '';   // the tag is the card's ::before (its word comes from data-tag), so it is read from the computed style, not from a text node
    const tag = word === '' ? null : { text: word, color: ps.color, bg: ps.backgroundColor, bottom: box(c).top + parseFloat(ps.top) + parseFloat(ps.height), top: box(c).top + parseFloat(ps.top) };
    const sentence = c.querySelector('.badge.blocked, strong, .wx-none') as HTMLElement | null;
    const cs = getComputedStyle(c);
    return {
      kind: c.getAttribute('data-testid') ?? c.className, box: box(c), bg: cs.backgroundColor, bl: parseFloat(cs.borderLeftWidth), blColor: cs.borderLeftColor, btnH: Math.round(c.querySelector('.btn')?.getBoundingClientRect().height ?? 0), radius: parseFloat(cs.borderTopLeftRadius), border: cs.borderTopWidth,
      tag,
      sentence: sentence ? { text: (sentence.textContent ?? '').trim(), color: getComputedStyle(sentence).color, size: parseFloat(getComputedStyle(sentence).fontSize), box: box(sentence), shown: sentence.getBoundingClientRect().height > 0 } : null,
      full: (c.textContent ?? '').trim(),
    };
  });
  const bg = (x: number, y: number): string => { for (const e of document.elementsFromPoint(x, y)) { const b = getComputedStyle(e).backgroundColor; if (b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; } return page_; };
  const band = (document.querySelector('[data-testid=weather-strip]') as HTMLElement).getBoundingClientRect();
  const edges: string[] = [];   // every pixel row of both page edges from the top down to the middle of the band: 1 px notches (the #1352 NIT) show here
  if (getComputedStyle(document.querySelector('[data-testid=weather-strip]')!).backgroundColor !== 'rgba(0, 0, 0, 0)' && document.querySelector('.wx-card.full')) for (let y = 0; y < Math.round(band.top + band.height / 2); y++) for (const x of [0, 1, innerWidth - 2, innerWidth - 1]) edges.push(bg(x, y));
  const tags = cards.filter((c) => (getComputedStyle(c, '::before').content.match(/^"(.*?)"/)?.[1] ?? '') !== '').length;
  const lines = document.querySelectorAll('[data-testid=rei-line]').length + document.querySelectorAll('[data-testid=urgent]').length;
  return { rows, page: page_, pair: { left: pair.left, right: pair.right }, edges, tags, lines, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
});
type M = Awaited<ReturnType<typeof measure>>;

function check(m: M, what: string, demo: boolean, sun = false): void {
  const rei = m.rows.filter((r) => r.kind === 'rei-line'); const urgent = m.rows.filter((r) => r.kind === 'urgent'); const reg = m.rows.filter((r) => r.kind === 'today-register');
  expect(rei.length, `${what}: a re-entry card`).toBeGreaterThan(0);
  expect(urgent.length, `${what}: the unknown-wait / wait card`).toBe(1);
  expect(reg.length, `${what}: the register card`).toBe(1);
  for (const r of m.rows) {
    expect(lum(r.bg), `${what}: «${r.kind}» is a white card`).toBeGreaterThan(0.9);
    expect(lum(m.page), `${what}: on the light page ground`).toBeGreaterThan(0.7);
    expect(r.radius, `${what}: rounded like the drawing's cards`).toBeGreaterThanOrEqual(16);
    expect(Math.abs(r.box.left - m.pair.left), `${what}: «${r.kind}» lines up with the two big buttons (left)`).toBeLessThanOrEqual(1);
    expect(Math.abs(r.box.right - m.pair.right), `${what}: «${r.kind}» lines up with the two big buttons (right)`).toBeLessThanOrEqual(1);
  }
  const sorted = m.rows.filter((r) => ['rei-line', 'urgent', 'today-register'].includes(r.kind)).sort((a, b) => a.box.top - b.box.top);   // the gaps of the card list; the weather prompt has the cut card between it and the list
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i]!.box.top - sorted[i - 1]!.box.bottom;
    if (sorted[i]!.kind === 'today-register' || sorted[i]!.kind === 'urgent' || sorted[i]!.kind === 'rei-line') expect(gap, `${what}: box to box gap between cards`).toBeGreaterThanOrEqual(6);
    expect(gap, `${what}: cards are not apart by more than one step`).toBeLessThanOrEqual(16);
  }
  for (const r of [...rei, ...urgent]) {
    expect(r.tag, `${what}: «${r.kind}» has its tag`).not.toBeNull();
    expect(r.full.toLowerCase().split(r.tag!.text.toLowerCase()).length, `${what}: the tag is drawn, not typed: the card's text has the word exactly as often as the sentence does`).toBe(r.sentence!.text.toLowerCase().split(r.tag!.text.toLowerCase()).length);
    expect(r.tag!.bottom, `${what}: the tag ends above the sentence`).toBeLessThanOrEqual(r.sentence!.box.top + 1);
    expect(r.tag!.top, `${what}: the tag sits on the card's top edge`).toBeLessThan(r.box.top);
    expect(ratio(r.tag!.color, r.tag!.bg), `${what}: tag text on its colour`).toBeGreaterThanOrEqual(4.5);
    expect(ratio(r.sentence!.color, r.bg), `${what}: «${r.kind}» sentence on the white card`).toBeGreaterThanOrEqual(4.5);
    expect(r.sentence!.text.toLowerCase(), `${what}: no new wording: the tag word is one the sentence already has`).toContain(r.tag!.text.toLowerCase());
    expect(r.sentence!.size, `${what}: the sentence is body size or larger`).toBeGreaterThanOrEqual(16);
  }
  for (const r of rei) {   // the re-entry ban is the strongest mark on the page: a thick red edge and a red tag with white text, stronger than the calmer wait card (bekçi finding 1 on #1353)
    expect(r.bl, `${what}: the re-entry card has a thick edge`).toBeGreaterThanOrEqual(4);
    expect(lum(r.blColor), `${what}: the edge is the dark red`).toBeLessThan(0.1);
    expect(r.blColor, `${what}: the edge is red, not ink`).toMatch(/^rgb\((1[0-9]{2}|[89][0-9]), \d{1,2}, \d{1,2}\)$/);
    expect(ratio(r.tag!.color, r.tag!.bg), `${what}: re-entry tag white on red`).toBeGreaterThanOrEqual(4.5);
    expect(lum(r.tag!.color), `${what}: re-entry tag text is light`).toBeGreaterThan(0.9);
    expect(lum(r.tag!.bg), `${what}: re-entry tag ground is the dark red`).toBeLessThan(0.1);
    expect(r.bl, `${what}: stronger edge than the wait card`).toBeGreaterThan(urgent[0]!.bl * 3);
    expect(ratio(urgent[0]!.tag!.bg, r.bg) < ratio(r.tag!.bg, r.bg), `${what}: the wait tag is calmer than the re-entry tag`).toBe(true);
  }
  expect(urgent[0]!.btnH, `${what}: the «Δείτε γιατί» target`).toBeGreaterThanOrEqual(sun ? 64 : 56);
  for (const r of rei) expect(r.sentence!.text, `${what}: the REI sentence, whole`).toMatch(/^.+ · Επανείσοδος(:| έως) .+$/);
  expect(urgent[0]!.sentence!.text, `${what}: «Άγνωστη αναμονή» (or the wait date) stays`).toMatch(/Άγνωστη αναμονή|Αναμονή λήγει/);
  expect(reg[0]!.full, `${what}: the register line stays`).toContain('Αρχείο ψεκασμών');
  expect(m.tags, `${what}: no card without a source line: one tag per re-entry line and per wait line, nothing from an unapproved rule`).toBe(m.lines);
  if (demo) expect(m.edges.length, `${what}: the edge scan ran`).toBeGreaterThan(0);
  if (demo) for (const c of m.edges) expect(lum(c), `${what}: the page edges above the tiles are dark: no 1 px notch`).toBeLessThan(0.1);
  expect(m.sw, `${what}: no sideways scroll`).toBeLessThanOrEqual(m.cw);
}

for (const width of [320, 375, 430]) {
  test(`Σήμερα cards on the season Demo at ${width} px: separate white cards, tag above the sentence, safety sentences whole, edges clean`, async ({ page }) => {
    await demoSeason(page, width);
    const m = await measure(page);
    check(m, `Demo ${width}`, true);
    test.info().annotations.push({ type: 'rk-1 cards demo', description: JSON.stringify({ width, cards: m.rows.map((r) => [r.kind, Math.round(r.box.top), Math.round(r.box.h)]) }) });
    if (process.env.RK1_SHOTS) { await page.setViewportSize({ width, height: 1500 }); await page.evaluate(() => { scrollTo(0, 0); return new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))); }); await page.screenshot({ path: `${process.env.RK1_SHOTS}/rk-1c-today-cards-demo-${width}-${process.env.RK1_SIDE ?? 'after'}.png` }); }
  });
}

for (const width of [320, 375, 430]) {
  test(`Σήμερα cards on a REAL farm (no Demo) at ${width} px: the same cards, the same words, no empty dark gap`, async ({ page }) => {
    await realFarm(page, width);
    const m = await measure(page);
    check(m, `real farm ${width}`, false);
    const hdr = await page.evaluate(() => ({ strip: Math.round(document.querySelector('.today > .ds-appbar-strip')!.getBoundingClientRect().height), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(hdr.strip, 'the empty strip is still at most the old 8 px gap').toBeLessThanOrEqual(8);
    test.info().annotations.push({ type: 'rk-1 cards real', description: JSON.stringify({ width, cards: m.rows.map((r) => [r.kind, Math.round(r.box.top), Math.round(r.box.h)]) }) });
    if (process.env.RK1_SHOTS) { await page.setViewportSize({ width, height: 1500 }); await page.evaluate(() => { scrollTo(0, 0); return new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))); }); await page.screenshot({ path: `${process.env.RK1_SHOTS}/rk-1c-today-cards-real-${width}-${process.env.RK1_SIDE ?? 'after'}.png` }); }
  });
}

test('Σήμερα cards in Daylight (Sun) mode on the season Demo at 375 px: the re-entry card is still the strongest mark, the target is 64 px', async ({ page }) => {
  await demoSeason(page, 375);
  await page.evaluate(() => document.documentElement.setAttribute('data-sun', ''));
  const m = await measure(page);
  check(m, 'Demo Daylight 375', false, true);   // the dark-edge scan does not apply: Daylight's band is white
});

// The escape attempt for the rule «the REI sentence stays readable»: the same measurement turns red when the sentence is painted in the card's own colour.
test('escape attempt: a REI sentence painted in the card colour fails the contrast check of this spec', async ({ page }) => {
  await demoSeason(page, 375);
  await page.addStyleTag({ content: '.today .cond .rei-today .badge.blocked { color:#fff !important; }' });
  const m = await measure(page);
  const r = m.rows.find((x) => x.kind === 'rei-line')!;
  expect(ratio(r.sentence!.color, r.bg), 'white on white is far below 4.5:1, so check() would be red').toBeLessThan(4.5);
  expect(() => check(m, 'mutated', true)).toThrow();
});
