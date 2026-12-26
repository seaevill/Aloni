import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';

// hata-181h (4), Σήμερα at large text: the tag «Επανείσοδος» on the re-entry card grows with the text, the card's top padding did not.
// The tag lay on the lock and on the first line of the sentence that says until when nobody goes back into the field.
const WIDTHS = [320, 340, 375, 390, 440];
const SIZES = [100, 112.5, 125, 150, 175, 200];

const resize = async (page: Page, width: number, size: number, sun: boolean): Promise<void> => {
  await page.setViewportSize({ width, height: 800 });
  await page.evaluate(([s, sn]) => { document.documentElement.toggleAttribute('data-sun', sn as boolean); document.documentElement.style.fontSize = `${(s as number) * (sn ? 1.125 : 1)}%`; }, [size, sun] as const);
};

/** What is wrong on the re-entry card: what the tag covers, and words that are split or cut. */
const broken = (page: Page) => page.getByTestId('rei-line').evaluate((card) => {
  const out: string[] = [];
  const badge = card.querySelector('.badge')!;
  const box = badge.getBoundingClientRect();
  const tag = getComputedStyle(card, '::before');
  const tagBottom = card.getBoundingClientRect().top + parseFloat(getComputedStyle(card).borderTopWidth) + parseFloat(tag.top) + parseFloat(tag.lineHeight);
  const node = badge.firstChild as Text;
  const all = document.createRange();
  all.selectNodeContents(badge);
  const first = [...all.getClientRects()].filter((r) => r.width > 0.5);
  if (Math.min(...first.map((r) => r.top)) < tagBottom - 4.5) out.push('the tag lies on the sentence');   // under 4.5 px it is the empty half of the line's leading
  // the lock is a drawn box, not text: centred beside the words, or on its own line above them when the card is very narrow for its text
  const lock = getComputedStyle(badge, '::before');
  const height = parseFloat(lock.height);
  const ownLine = first.every((r) => r.left < box.left + parseFloat(lock.width));
  const lockTop = ownLine ? box.top + parseFloat(getComputedStyle(badge).paddingTop) : box.top + (box.height - height) / 2;
  if (lockTop < tagBottom - 0.5) out.push(`the tag lies ${Math.round(tagBottom - lockTop)} px on the lock`);
  for (const m of node.data.matchAll(/[^\s-]+-?/g)) {   // «Re-entry» may break at its hyphen, as it does at normal size
    const range = document.createRange();
    range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0.5);
    if (new Set(rects.map((r) => Math.round(r.top / 8))).size > 1) out.push(`split «${m[0]}»`);
    if (rects.some((r) => r.right > card.getBoundingClientRect().right || r.right > innerWidth)) out.push(`outside «${m[0]}»`);
  }
  return out;
});

// a signed label gives «until <time>», an unsigned one «unknown» (safety rule 1: never a default)
for (const signed of [true, false]) {
  test(`the re-entry card (${signed ? 'running' : 'unknown'}) keeps its lock and its sentence clear of the tag at every text size`, async ({ page }) => {
    test.setTimeout(180_000);
    await fixClock(page);
    await iphone(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setup(page, signed);
    await spray(page);
    await page.getByTestId('spray-save').click();
    await expect(page.getByTestId('spray-saved')).toBeVisible();
    for (const lang of ['el', 'tr', 'en']) {
      await page.setViewportSize({ width: 375, height: 800 });
      await page.evaluate((l) => localStorage.setItem('lang', l), lang);
      await page.reload();
      await goTab(page, 'today');
      await expect(page.getByTestId('rei-line')).toHaveAttribute('data-state', signed ? 'running' : 'unknown');
      for (const sun of [false, true]) for (const size of SIZES) for (const width of WIDTHS) {
        await resize(page, width, size, sun);
        expect.soft(await broken(page), `${lang}${sun ? ', Daylight' : ''}, ${size} %, ${width} px`).toEqual([]);
        // at normal and one step larger text the card is what it was
        if (size <= 112.5 && !sun) await expect.soft(page.getByTestId('rei-line')).toHaveCSS('padding-top', '10px');
      }
    }
  });
}
