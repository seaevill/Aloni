import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { setup, spray } from './helpers/farm';
import { closeCutList, openCutList } from './helpers/cut-list';

// rk-1 (4b): the cut block's header is the drawing's first card (docs/design/hedef-2026-12-14/img/simera.png): white, green «Κοπή σήμερα» tag, a dark «Λίστα κοπής» button.
// The button keeps the count WITH its unit (never a bare number, hata-67) and counts only free plantings. The planting rows live in that sheet (4c-2).
// rk-1 (4b-4): as in the drawing, the card comes right after the top block (weather, re-entry and wait lines), ABOVE the two big record buttons.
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
  const pair = document.querySelector('.today .pair')!.getBoundingClientRect();
  const cond = document.querySelector('[data-testid=conditions]')!.getBoundingClientRect();
  return {
    condBottom: cond.bottom,
    card: box(card), bg: cs.backgroundColor, radius: parseFloat(cs.borderTopLeftRadius), pair: { left: pair.left, right: pair.right, top: pair.top },
    tag: { text: tag.content.match(/^"(.*?)"/)?.[1] ?? '', color: tag.color, bg: tag.backgroundColor, top: box(card).top + parseFloat(tag.top) },
    button: box(button), fill: { top: box(button).top + parseFloat(bs.borderTopWidth), bottom: box(button).bottom - parseFloat(bs.borderBottomWidth) }, clip: bs.backgroundClip, buttonBg: bs.backgroundColor, buttonFg: bs.color, buttonText: button.innerText.replace(/\s+/g, ' ').trim(),
    listFont: parseFloat(getComputedStyle(card.querySelector('.cut-list')!).fontSize),
    heading: card.querySelector('h2')!.textContent, headingBox: box(card.querySelector('h2')!), note: box(card.querySelector('[data-testid=cut-note]')!),
    tagBottom: box(card).top + parseFloat(cs.borderTopWidth) + parseFloat(tag.top) + parseFloat(tag.height),
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
  };
});
type M = Awaited<ReturnType<typeof measure>>;

/** The free plantings the sheet lists: what the card's number must say. */
async function freeInList(page: Page): Promise<number> {
  const n = await (await openCutList(page)).locator('[data-testid="cut"][data-state="free"]').count();
  await closeCutList(page);
  return n;
}

function check(m: M, what: string, free: number): void {
  expect(lum(m.bg), `${what}: white card`).toBeGreaterThan(0.9);
  expect(m.radius, `${what}: rounded like the drawing's cards`).toBeGreaterThanOrEqual(16);
  expect(Math.abs(m.card.left - m.pair.left), `${what}: lines up with the two big buttons (left)`).toBeLessThanOrEqual(1);
  expect(Math.abs(m.card.right - m.pair.right), `${what}: lines up with the two big buttons (right)`).toBeLessThanOrEqual(1);
  expect(m.tag.text, `${what}: the green tag`).toBe('Κοπή σήμερα');
  expect(ratio(m.tag.color, m.tag.bg), `${what}: tag contrast`).toBeGreaterThanOrEqual(4.5);
  expect(m.tag.top, `${what}: the tag does not cover the top block above`).toBeGreaterThanOrEqual(m.condBottom - 1);
  expect(m.card.bottom, `${what}: the card is above the two big buttons`).toBeLessThanOrEqual(m.pair.top + 1);
  // bekçi RED on #1359: the card had no bottom padding (text and button sat on the edge) and the tag almost touched the text
  expect(m.card.bottom - m.note.bottom, `${what}: space under the text`).toBeGreaterThanOrEqual(8);
  expect(m.clip, `${what}: the dark fill stops inside the 56 px target`).toBe('padding-box');
  expect(m.card.bottom - m.fill.bottom, `${what}: space under the button`).toBeGreaterThanOrEqual(8);
  expect(m.fill.top - m.card.top, `${what}: space over the button`).toBeGreaterThanOrEqual(8);
  expect(m.note.top - m.tagBottom, `${what}: space between the tag and the text`).toBeGreaterThanOrEqual(4);
  expect(m.heading, `${what}: the heading is still there for a screen reader`).toBe('Για κοπή σήμερα');
  expect(m.headingBox.h, `${what}: and is not drawn a second time under the tag`).toBeLessThanOrEqual(2);
  expect(lum(m.buttonBg), `${what}: dark button`).toBeLessThan(0.1);
  expect(ratio(m.buttonFg, m.buttonBg), `${what}: button contrast`).toBeGreaterThanOrEqual(4.5);
  expect(m.listFont, `${what}: «Λίστα κοπής» is 16 px (bekçi on #1359: a later rule made it 14 px)`).toBe(16);
  expect(m.button.h, `${what}: button target`).toBeGreaterThanOrEqual(56 - 0.1);
  expect(m.button.right, `${what}: the button is inside the card`).toBeLessThanOrEqual(m.card.right);
  expect(m.buttonText, `${what}: the number always has its unit, then the approved label`).toBe(`${free} ${free === 1 ? 'φύτευση' : 'φυτεύσεις'} Λίστα κοπής`);
  expect(m.sw, `${what}: no sideways scroll`).toBeLessThanOrEqual(m.cw);
}

for (const width of [320, 375, 430]) {
  test(`Σήμερα cut card on the season Demo at ${width} px`, async ({ page }) => {
    await demoSeason(page, width);
    const free = await freeInList(page);
    expect(free, 'the Demo has free plantings').toBeGreaterThan(0);
    check(await measure(page), `Demo ${width}`, free);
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
  await expect(page.getByTestId('today-held'), 'the sprayed planting is held').toBeVisible();   // Σήμερα re-reads after the save; measuring before that saw it still free (CI)
  const list = await openCutList(page);
  expect(await list.getByTestId('cut-line').count(), 'the sprayed planting has a row in the sheet').toBeGreaterThan(await list.locator('[data-testid="cut"][data-state="free"]').count());   // escape attempt: a button that counted every row would show this bigger number
  await closeCutList(page);
  check(await measure(page), 'real farm', 0);
});

test('Σήμερα cut card in Daylight (Sun) mode at 375 px keeps the same space around its content', async ({ page }) => {
  await demoSeason(page, 375);
  await page.evaluate(() => document.documentElement.setAttribute('data-sun', ''));
  const m = await measure(page);
  expect(m.card.bottom - m.fill.bottom).toBeGreaterThanOrEqual(8);
  expect(m.card.bottom - m.note.bottom).toBeGreaterThanOrEqual(8);
  expect(m.note.top - m.tagBottom).toBeGreaterThanOrEqual(4);
});

test('escape attempt: a card without bottom padding fails the check of this spec', async ({ page }) => {
  await demoSeason(page, 375);
  await page.addStyleTag({ content: '.today .cut-card { padding-bottom:0 !important; }' });
  const m = await measure(page);
  expect(() => check(m, 'mutated', 0)).toThrow(/space under/);
});

test('escape attempt: a button painted in the card colour fails the check of this spec', async ({ page }) => {
  await demoSeason(page, 375);
  await page.addStyleTag({ content: '.today .cut-card .cut-count { background-color:#fff !important; }' });
  const m = await measure(page);
  expect(() => check(m, 'mutated', 0)).toThrow(/dark button/);
});

test('escape attempt: the card put back under the two big buttons fails the check of this spec', async ({ page }) => {
  await demoSeason(page, 375);
  await page.evaluate(() => document.querySelector('[data-testid=cut-head]')!.before(document.querySelector('.today .pair')!));
  const m = await measure(page);
  expect(() => check(m, 'mutated', 0)).toThrow(/top block above|above the two big buttons/);
});

// rk-1 (4b-5): the card says how many crates are ordered for TODAY. The «no waiting period» note (about the plantings) is never read as said about the ordered crates: since 4b-7 the button row is between them.
const card = (page: Page) => page.getByTestId('cut-head');

for (const width of [320, 375, 390]) {
  test(`season Demo at ${width} px: the card says today's ordered crates, apart from the waiting-period note`, async ({ page }) => {
    await demoSeason(page, width);
    await expect(card(page).getByTestId('cut-total')).toHaveText(/^\d+[¼½¾]? κλούβες$/);
    const gap = await page.evaluate(() => {
      const box = (id: string) => document.querySelector(`[data-testid=${id}]`)!.getBoundingClientRect();
      const pill = box('cut-total'); const card = box('cut-head'); const button = document.querySelector('[data-testid=num-cut]')!;
      return { aboveNote: box('cut-note').top - pill.bottom, overFill: button.getBoundingClientRect().top + parseFloat(getComputedStyle(button).borderTopWidth) - pill.bottom, onEdge: pill.top < card.top && pill.bottom > card.top, underTop: pill.top - box('conditions').bottom, inside: card.right - pill.right, sw: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(gap.aboveNote, 'the buttons stand between the crate pill and the note about the plantings (rk-1 4b-7)').toBeGreaterThanOrEqual(48);
    expect(gap.overFill, 'does not cover the dark button').toBeGreaterThanOrEqual(-0.5);
    expect(gap.onEdge, 'on the top edge of the card').toBe(true);
    expect(gap.underTop, 'does not cover the block above').toBeGreaterThanOrEqual(-0.5);
    expect(gap.inside, 'inside the card sideways').toBeGreaterThanOrEqual(8);
    expect(gap.sw, 'no sideways scroll').toBeLessThanOrEqual(0);
    if (width < 360) await expect(card(page).getByTestId('cut-clients'), 'no room at 320 px: left out, never drawn over the tag').toBeHidden();
    else {
      await expect(card(page).getByTestId('cut-clients')).toHaveText(/^\d+ πελάτ(ης|ες)$/);
      const chip = await page.evaluate(() => {
        const head = document.querySelector('[data-testid=cut-head]')!; const cs = getComputedStyle(head); const tag = getComputedStyle(head, '::before');
        const tagRight = head.getBoundingClientRect().left + parseFloat(cs.borderLeftWidth) + parseFloat(tag.left) + parseFloat(tag.width) + parseFloat(tag.paddingLeft) + parseFloat(tag.paddingRight);
        const c = document.querySelector('[data-testid=cut-clients]')!.getBoundingClientRect(); const pill = document.querySelector('[data-testid=cut-total]')!.getBoundingClientRect();
        return { afterTag: c.left - tagRight, beforePill: pill.left - c.right, sameRow: Math.abs(c.top + c.height / 2 - (pill.top + pill.height / 2)) };
      });
      expect(chip.afterTag, 'beside the green tag, not under it').toBeGreaterThanOrEqual(1.5);
      expect(chip.beforePill, 'does not touch the crate pill').toBeGreaterThanOrEqual(2);
      expect(chip.sameRow, 'one line, the card does not grow').toBeLessThanOrEqual(2);
    }
    await expect(card(page), 'the share from free fields is not defined yet (Bora)').not.toContainText('ελεύθερα χωράφια');
  });
}

test('escape attempt: with no order list the card invents no crates', async ({ page }) => {
  await open(page, 375);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  await expect(card(page)).toBeVisible();
  await expect(page.getByTestId('tomorrow-noimport')).toBeVisible();   // control: the order list was read and there is none
  for (const id of ['cut-orders', 'cut-total', 'cut-clients']) await expect(card(page).getByTestId(id)).toHaveCount(0);
});

test('escape attempt: the day changes while Σήμερα stays open: yesterday\'s crates are not left on the card', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.clock.install({ time: new Date(MORNING) });
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(card(page).getByTestId('cut-total')).toBeVisible();
  await page.clock.setSystemTime(new Date('2027-03-01T05:30:00Z'));   // a day with no order in the Demo
  await page.clock.runFor(61_000);
  await expect(card(page).getByTestId('cut-orders')).toHaveCount(0);
});

// rk-1 (4b-7): the card's second button, «Καταγραφή», as drawn: outlined, beside «Λίστα κοπής». It is the SAME harvest button that stood under the card (never two ways on one screen).
for (const width of [320, 375, 430]) {
  test(`season Demo at ${width} px: «Καταγραφή» sits on the card beside «Λίστα κοπής» and opens the harvest form with nothing chosen`, async ({ page }) => {
    await demoSeason(page, width);
    await expect(page.getByTestId('harvest-open'), 'one harvest button on Σήμερα, not two').toHaveCount(1);
    const record = card(page).getByTestId('harvest-open');
    await expect(record).toHaveText('Καταγραφή');
    await expect(record).toHaveAccessibleName('Καταγραφή συγκομιδής');
    await expect(page.locator('.today .pair').getByTestId('spray-open'), 'the spraying button stays under the card').toBeVisible();
    const m = await page.evaluate(() => {
      const list = document.querySelector('[data-testid=num-cut]')!; const rec = document.querySelector('[data-testid=cut-head] [data-testid=harvest-open]')!;
      const a = list.getBoundingClientRect(); const b = rec.getBoundingClientRect(); const c = document.querySelector('[data-testid=cut-head]')!.getBoundingClientRect();
      return { apart: b.left - a.right, level: Math.abs(a.top - b.top) + Math.abs(a.bottom - b.bottom), h: b.height, inside: c.right - b.right, under: c.bottom - (b.bottom - parseFloat(getComputedStyle(rec).borderBottomWidth)), bg: getComputedStyle(rec).backgroundColor, sw: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(m.apart, 'to the right of the dark button, not over it').toBeGreaterThanOrEqual(4);
    expect(m.level, 'the same row').toBeLessThanOrEqual(2);
    expect(m.h, 'target size').toBeGreaterThanOrEqual(56 - 0.1);
    expect(m.inside).toBeGreaterThanOrEqual(8);
    expect(m.under).toBeGreaterThanOrEqual(8);
    expect(lum(m.bg), 'outlined, not a second dark button').toBeGreaterThan(0.6);
    expect(m.sw, 'no sideways scroll').toBeLessThanOrEqual(0);
    await record.click();
    await expect(page.getByTestId('harvest-save')).toBeVisible();
    await expect(page.getByTestId('harvest-chosen'), 'the card button never picks a planting for the grower').toHaveCount(0);
  });
}

// rk-1 (4b-7): two buttons side by side only while both labels fit. At large text they stand one under the other; a label is never cut inside a word.
for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}: at 112.5–200 % text the card's two buttons keep their words whole`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await demoSeason(page, 375);
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    for (const size of [100, 112.5, 125, 150, 175, 200]) for (const width of [320, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 812 });
      await page.evaluate((p) => { document.documentElement.style.fontSize = `${document.documentElement.dataset.sun === undefined ? p : p * 1.125}%`; }, size);
      const broken = () => page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll('[data-testid=cut-head] button')) {
          const edge = el.getBoundingClientRect().right + 0.5;
          const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) for (const m of node.data.matchAll(/[^\s\-–]+/g)) {
            const range = document.createRange(); range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
            const rects = [...range.getClientRects()].filter((r) => r.width > 0.5);
            if (new Set(rects.map((r) => Math.round(r.top / 8))).size > 1) out.push(`split «${m[0]}»`);
            if (rects.some((r) => r.right > edge)) out.push(`past «${m[0]}»`);
          }
        }
        if (document.documentElement.scrollWidth > innerWidth) out.push('sideways');
        return out;
      });
      await expect.soft.poll(broken, { message: `${size} % ${width}`, timeout: 2000 }).toEqual([]);
    }
  });
}
