import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-181h (3), Σήμερα at large text: «Καθυστερημένες» broke inside the word, and the button of the wait card squeezed «Άγνωστη αναμονή · …» to a column 8 px wide,
// the button drawn over it and the tag «Αναμονή» lying on the sentence.
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];
const SIZES = [100, 112.5, 125, 150, 175, 200];

async function open(page: Page, lang: string): Promise<void> {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.clock.setFixedTime(new Date('2026-11-20T15:00:00Z'));
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'today');
  await expect(page.getByTestId('urgent')).toBeVisible();
  await expect(page.locator('.today h3.late')).toBeVisible();
}

const resize = async (page: Page, width: number, size: number, sun: boolean): Promise<void> => {
  await page.setViewportSize({ width, height: 800 });
  await page.evaluate(([s, sn]) => { document.documentElement.toggleAttribute('data-sun', sn as boolean); document.documentElement.style.fontSize = `${(s as number) * (sn ? 1.125 : 1)}%`; }, [size, sun] as const);
};

/** What is wrong on the «late» heading and the wait card. */
const broken = (page: Page) => page.evaluate(() => {
  const out: string[] = [];
  const card = document.querySelector('[data-testid="urgent"]')!;
  const sentence = card.querySelector('strong')!;
  const late = document.querySelector('.today h3.late');   // the season Demo has late jobs (open() waits for the heading); the farm with a running wait has none
  for (const el of late ? [late, sentence] : [sentence]) {
    const box = el.getBoundingClientRect();
    const node = el.firstChild as Text;
    for (const m of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0.5);
      if (new Set(rects.map((r) => Math.round(r.top / 8))).size > 1) out.push(`split «${m[0]}»`);
      if (rects.some((r) => r.right > box.right + 0.5 || r.right > innerWidth)) out.push(`outside «${m[0]}»`);
    }
  }
  const s = sentence.getBoundingClientRect();
  const b = card.querySelector('button')!.getBoundingClientRect();
  // the button may reach into the card's padding: compared with the lines of the sentence, not with its box
  const range = document.createRange();
  range.selectNodeContents(sentence);
  if ([...range.getClientRects()].some((r) => r.right > b.left + 0.5 && r.left < b.right - 0.5 && r.bottom > b.top + 4 && r.top < b.bottom - 4)) out.push('the button lies on the sentence');
  const tag = getComputedStyle(card, '::before');
  const tagBottom = card.getBoundingClientRect().top + parseFloat(getComputedStyle(card).borderTopWidth) + parseFloat(tag.top) + parseFloat(tag.lineHeight);
  if (s.top < tagBottom - 4.5) out.push(`the tag lies ${Math.round(tagBottom - s.top)} px on the sentence`);   // under 4.5 px it is the empty half of the line's leading
  return out;
});

for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}: on Σήμερα the late heading and the wait card keep their words whole at every text size`, async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, lang);
    for (const size of SIZES) for (const width of WIDTHS) {
      await resize(page, width, size, sun);
      expect.soft(await broken(page), `${size} %, ${width} px`).toEqual([]);
    }
  });
}

// the card has two sentences: «unknown» (the season Demo, above) and a waiting period that is running, which is longer
test('on a real farm the card of a running waiting period keeps its words whole at every text size', async ({ page }) => {
  test.setTimeout(180_000);
  await fixClock(page);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  for (const lang of ['el', 'tr', 'en']) {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.evaluate((l) => localStorage.setItem('lang', l), lang);
    await page.reload();
    await goTab(page, 'today');
    await expect(page.getByTestId('urgent').locator('strong')).toContainText({ el: 'Αναμονή λήγει', tr: 'Bekleme', en: 'Waiting' }[lang]!);
    for (const sun of [false, true]) for (const size of SIZES) for (const width of WIDTHS) {
      await resize(page, width, size, sun);
      expect.soft(await broken(page), `${lang}${sun ? ', Daylight' : ''}, ${size} %, ${width} px`).toEqual([]);
    }
  }
});

test('at 100 and 112.5 % the button of the wait card stays beside the sentence on a 390 px phone, and the heading keeps its size', async ({ page }) => {
  await open(page, 'el');
  for (const size of [100, 112.5]) for (const sun of [false, true]) {
    await resize(page, 390, size, sun);
    const [sentence, button, heading, root] = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="urgent"]')!;
      const s = card.querySelector('strong')!.getBoundingClientRect();
      const b = card.querySelector('button')!.getBoundingClientRect();
      return [{ right: s.right, top: s.top, bottom: s.bottom }, { left: b.left, top: b.top, bottom: b.bottom }, parseFloat(getComputedStyle(document.querySelector('.today h3.late')!).fontSize), parseFloat(getComputedStyle(document.documentElement).fontSize)] as const;
    });
    expect(button.left, `${size} ${sun}`).toBeGreaterThanOrEqual(sentence.right);
    expect(button.top, `${size} ${sun}`).toBeLessThan(sentence.bottom);
    expect(heading / root, `${size} ${sun}`).toBeCloseTo(17 / 16, 3);
  }
});
