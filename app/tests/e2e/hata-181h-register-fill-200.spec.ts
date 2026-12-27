import { expect, test, type Page } from '@playwright/test';
import { setup } from './helpers/farm';
import { iphone } from './helpers/iphone';

// hata-181h (7): with a correction form open in the register, the page slid sideways or a box passed its card at large text. The Demo register is read only, so this needs a real farm.
const WIDTHS = [320, 340, 360, 375, 390, 414, 440];
const ZOOMS = ['100%', '112.5%', '125%', '150%', '200%'];

async function openRegister(page: Page, lang: string) {
  await iphone(page);
  await setup(page, true);
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'products', 'job_spray', 'job_plantings', 'workers'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll();
      tx.oncomplete = () => ok();
      pl.onsuccess = () => {
        const p = (pl.result as Array<{ id: string; farm_id: string }>)[0]!;
        tx.objectStore('products').put({ id: 'h7-p', farm_id: p.farm_id, name: 'bacillus amyloliquefaciens', type: 'fungicide', unit: 'kg' });
        tx.objectStore('job_plantings').put({ id: 'h7-l', farm_id: p.farm_id, job_id: 'h7-j', planting_id: p.id, area_str_treated: '0.25' });
        tx.objectStore('workers').put({ id: 'h7-w', farm_id: p.farm_id, name: 'Αλέξανδρος-Κωνσταντίνος Παπαδημητρόπουλος' });
        tx.objectStore('job_spray').put({ id: 'h7-s', farm_id: p.farm_id, job_id: 'h7-j', product_id: 'h7-p', sprayed_at: '2026-11-20T08:00:00Z', dose_str: '0.025', dose_unit: 'ml/str' });
      };
    };
  }));
  await page.evaluate((l) => localStorage.setItem('lang', l), lang);   // after the setup, which taps Greek words
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-line').first()).toBeVisible();
  await page.addStyleTag({ content: 'html { font-size: var(--zoom, 100%); } html[data-sun] { font-size: calc(var(--zoom, 100%) * 1.125); }' });
}

/** Page width past the screen, and controls of the open correction form or box that pass the edge of their card. */
const faults = (page: Page) => page.getByTestId('register').evaluate((screen) => {
  const out: string[] = [];
  const over = document.documentElement.scrollWidth - innerWidth;
  if (over > 0) out.push(`the page slides ${over} px sideways`);
  const controls = screen.querySelectorAll('.register-fill-edit > .input, .register-fill-edit > .btn, [data-testid="spray-correction"] .input, [data-testid="spray-correction"] button');
  if (controls.length < 2) out.push(`only ${controls.length} controls seen`);
  for (const el of controls) {
    const edge = el.closest('.card')!.getBoundingClientRect().right;
    // a long product name keeps its list column wider than the card (as before this fix): a box in that list may be as wide as the name over it, not wider
    const name = el.closest('.register-fill-edit')?.parentElement!.querySelector(':scope > span');
    const past = el.getBoundingClientRect().right - Math.max(edge, name?.getBoundingClientRect().right ?? edge);
    if (past > 0.5) out.push(`<${el.tagName.toLowerCase()}> passes its card by ${past.toFixed(1)} px`);
  }
  // a unit or a worker name of the correction form drawn on two lines (a unit may wrap at its slash, a double name at its hyphen)
  for (const el of screen.querySelectorAll('[data-testid="spray-correction"] .seg button')) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
      for (const m of n.data.matchAll(/[^\s/-]+/g)) {
        const range = document.createRange();
        range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
        if (m[0].length > 10) continue;   // the long made-up name is wider than any button at large text
        if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) out.push(`split «${m[0]}»`);
      }
    }
  }
  // a date and time box cannot wrap: its whole value must fit, or the hour is cut off
  for (const el of screen.querySelectorAll<HTMLInputElement>('[data-testid="spray-correction"] input[type="datetime-local"]')) {
    const box = el.offsetWidth;
    el.style.width = 'max-content';
    el.style.maxWidth = 'none';   // styles.css caps every control at 100%: without this the value never reads wider than its box
    const whole = el.offsetWidth;
    el.style.removeProperty('width');
    el.style.removeProperty('max-width');
    if (whole > box + 0.5) out.push(`a date box is ${whole - box} px narrower than its value`);
    if (parseFloat(getComputedStyle(el).fontSize) < 12) out.push(`a date box is drawn at ${getComputedStyle(el).fontSize}`);
  }
  return out;
});

async function measure(page: Page) {
  for (const sun of [false, true]) {
    await page.evaluate((on) => { document.documentElement.toggleAttribute('data-sun', on); }, sun);
    for (const zoom of ZOOMS) {
      await page.evaluate((z) => document.documentElement.style.setProperty('--zoom', z), zoom);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 667 });
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));   // the date boxes are fitted a frame after a resize
        expect.soft(await faults(page), `${sun ? 'Daylight, ' : ''}${zoom}, ${width} px`).toEqual([]);
      }
    }
  }
}

for (const lang of ['el', 'tr', 'en']) {
  test(`${lang}: the spray correction form does not slide the page at large text`, async ({ page }) => {
    await openRegister(page, lang);
    await page.locator('[data-testid="register-fillin-item"][data-code="missing_start_time"]').getByTestId('register-fill-go').click();
    await expect(page.getByTestId('spray-correction')).toBeVisible();
    await measure(page);
  });

  test(`${lang}: the registration number boxes stay inside their cards at large text`, async ({ page }) => {
    await openRegister(page, lang);
    await page.locator('[data-testid="register-fillin-item"][data-code="missing_authorisation_number"]').getByTestId('register-fill-go').click();
    await expect(page.getByTestId('register-fill-reg')).toBeVisible();
    await page.getByTestId('register-cause-auth').click();
    await page.getByTestId('register-cause-go').click();
    await expect(page.getByTestId('register-cause-reg')).toBeVisible();
    await measure(page);
  });
}
