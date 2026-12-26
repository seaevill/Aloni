import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';

// hata-181h (1): at large text the Άλλα menu broke long names in the middle («Φωτογραφίες», «Πληροφορίες», «Εβδομαδιαία», «Fotoğraflar», «Çalışanlar», «Information»).
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];

async function open(page: Page, lang: string) {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('nav.tabs [data-tab="more"]').click();
  await expect(page.getByTestId('open-settings')).toBeVisible();
  await page.addStyleTag({ content: 'html { font-size: var(--zoom, 100%); } html[data-sun] { font-size: calc(var(--zoom, 100%) * 1.125); }' });
}

/** Words of the menu drawn on two lines, or past an edge of their row or of the phone. A word with its own hyphen may wrap there. */
const broken = (page: Page) => page.locator('.more-v2').evaluate((screen) => {
  const out: string[] = [];
  let words = 0;
  const walker = document.createTreeWalker(screen.querySelector('.more-menu')!, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const b = node.parentElement!.closest('button, h2')!.getBoundingClientRect();
    for (const m of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      if (rects.length) words++;
      if (new Set(rects.map((r) => Math.round(r.top))).size > 1 && !/[-/]/.test(m[0])) out.push(`split «${m[0]}»`);
      if (rects.some((r) => r.right > b.right + 0.5 || r.left < b.left - 0.5)) out.push(`outside «${m[0]}»`);
    }
  }
  if (words < 11) out.push(`only ${words} words seen`);
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page slides sideways');
  return [...new Set(out)];
});

const zoom = (page: Page, z: string) => page.evaluate((v) => document.documentElement.style.setProperty('--zoom', v), z);

for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}: no name in the Άλλα menu is cut at large text`, async ({ page }) => {
    test.slow();
    await open(page, lang);
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    for (const size of ['125%', '150%', '175%', '200%']) {
      await zoom(page, size);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 667 });
        expect.soft(await broken(page), `${size}, ${width} px`).toEqual([]);
      }
    }
  });
}

test('at normal text size no name is cut and nothing in the menu moves or changes size', async ({ page }) => {
  test.slow();
  await open(page, 'el');
  for (const lang of ['EL', 'TR', 'EN']) for (const sun of [false, true]) {
    await page.getByRole('button', { name: lang, exact: true }).click();
    await page.evaluate((s) => { document.documentElement.toggleAttribute('data-sun', s); }, sun);
    for (const size of ['100%', '112.5%']) for (const width of WIDTHS) {
      await zoom(page, size);
      await page.setViewportSize({ width, height: 667 });
      const at = `${lang}${sun ? ' Daylight' : ''}, ${size}, ${width} px`;
      expect(await broken(page), at).toEqual([]);
      // the menu with and without the rules of hata-181h (1): the same
      const [limited, free] = await page.locator('.more-menu').evaluate((menu) => {
        const read = () => [...menu.querySelectorAll('*')].map((el) => {
          const r = el.getBoundingClientRect();
          return `${el.tagName} ${getComputedStyle(el).fontSize} ${[r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10)).join(' ')}`;
        });
        const limited = read();
        const off = document.createElement('style');
        off.textContent = '.more-group { container-type:normal !important; } .more-group .ds-lrow { flex-wrap:nowrap !important; }'
          + ' .more-group .ds-lrow-text { flex:1 !important; min-width:0 !important; } .more-group .ds-lrow-title { font-size:var(--t-row) !important; overflow-wrap:anywhere !important; }';
        document.head.append(off);
        const free = read();
        off.remove();
        return [limited, free];
      });
      expect(limited.length).toBeGreaterThan(30);
      expect(limited, at).toEqual(free);
    }
  }
});
