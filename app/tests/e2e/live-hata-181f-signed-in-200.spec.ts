import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// hata-181f (2b): at large text the sign-in block of «Ρυθμίσεις και σύνδεση» (waiting for the code, and signed in) was cut off or split the e-mail address. MOCK backend: nothing leaves the machine.
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];
const EMAIL = 'bora@example.org';
const GRANT = { access_token: 'a-new', refresh_token: 'r-new', expires_in: 3600, user: { id: 'u-new', email: EMAIL } };

async function open(page: Page, lang: string, email = EMAIL) {
  const answer = (body: string) => ({ status: 200, contentType: 'application/json', body });
  await page.route('**/mock/auth/v1/otp', (r) => r.fulfill(answer('{}')));
  await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(answer(JSON.stringify({ ...GRANT, user: { id: 'u-new', email } }))));
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"P0002","message":"no invitation"}' }));
  await page.route('**/mock/rest/v1/farm_members*', (r) => r.fulfill(answer('[]')));
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await openSettings(page);
}

async function askCode(page: Page, email = EMAIL) {
  await page.getByTestId('sign-in').locator('input').first().fill(email);
  await page.getByTestId('signin-send').click();
  await expect(page.getByTestId('signin-sent')).toBeVisible();
}

async function enterCode(page: Page) {
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456');
  await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('create-farm')).toBeVisible();   // the longest signed-in block: address, farm code, first-farm form, sign out
}

/** Waits for one painted frame after a size change and no longer: the farm code must already be fitted in that frame (codeFit.ts). */
const settled = (page: Page) => page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done))));

/** Words of the block drawn on two lines, and words or controls past an edge of their button or card. A word with a hyphen inside may wrap there. SignIn draws the address and the farm code in pieces that end at «@» or «-»: each piece must stay whole. */
const broken = (page: Page, testid: string) => page.getByTestId(testid).evaluate((card) => {
  const out: string[] = [];
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  const lines = (node: Text, from: number, to: number) => {
    const range = document.createRange();
    range.setStart(node, from); range.setEnd(node, to);
    return [...range.getClientRects()].filter((r) => r.width > 0);
  };
  const edge = card.getBoundingClientRect();
  let words = 0;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const b = (node.parentElement!.closest('button') ?? card).getBoundingClientRect();
    for (const m of node.data.matchAll(/[^\s\u200b]+/g)) {
      const rects = lines(node, m.index, m.index + m[0].length);
      if (rects.length) words++;
      if (new Set(rects.map((r) => Math.round(r.top))).size > 1 && !/.-./.test(m[0])) out.push(`split «${m[0]}»`);
      if (rects.some((r) => r.right > b.right + 0.5 || r.left < b.left - 0.5)) out.push(`outside «${m[0]}»`);
    }
  }
  for (const el of card.querySelectorAll('input, button')) {
    const r = el.getBoundingClientRect();
    if (r.right > edge.right + 0.5 || r.left < edge.left - 0.5) out.push(`${el.tagName.toLowerCase()} past the card`);
  }
  if (words < 4) out.push(`only ${words} words seen`);
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page slides sideways');
  return [...new Set(out)];
});

async function sweep(page: Page, testid: string, sun: boolean) {
  await page.addStyleTag({ content: 'html { font-size: var(--zoom); } html[data-sun] { font-size: calc(var(--zoom) * 1.125); }' });
  if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
  for (const zoom of ['125%', '150%', '175%', '200%']) {
    await page.evaluate((z) => document.documentElement.style.setProperty('--zoom', z), zoom);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 667 });
      await settled(page);
      expect.soft(await broken(page, testid), `${testid}, ${zoom}, ${width} px`).toEqual([]);
    }
  }
}

for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}: waiting for the code, nothing is cut at large text`, async ({ page }) => {
    test.slow();
    await open(page, lang);
    await askCode(page);
    await sweep(page, 'sign-in', sun);
  });
  test(`${lang}${sun ? ', Daylight mode' : ''}: signed in, nothing is cut at large text`, async ({ page }) => {
    test.slow();
    await open(page, lang);
    await askCode(page);
    await enterCode(page);
    await sweep(page, 'signed-in', sun);
  });
}

test('at normal text size the address stays in one piece on its line and nothing is cut', async ({ page }) => {
  await open(page, 'el');
  await askCode(page);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 667 });
    expect(await broken(page, 'sign-in'), `sign-in ${width} px`).toEqual([]);
  }
  await enterCode(page);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 667 });
    await settled(page);
    expect(await broken(page, 'signed-in'), `signed-in ${width} px`).toEqual([]);
  }
});

/** The phone's own farm is the first id the app makes: fixes the farm code, because its width depends on its letters. */
const fixCode = (page: Page, code: string) => page.addInitScript((id) => {
  const real = crypto.randomUUID.bind(crypto);
  let first = true;
  crypto.randomUUID = () => (first ? ((first = false), id as `${string}-${string}-${string}-${string}-${string}`) : real());
}, code);

/** hata-181h (10), bekçi #1445 note D: on a phone with room for it, the farm code was still split at a hyphen. A fixed code, because its width depends on its letters. */
const CODE = '7c3a9f1e-4e95-4d95-a1b2-9f8e7d6c5b4a';
const onOneLine = { '100%': [375, 390, 430, 440], '112.5%': [430, 440] };

for (const lang of ['el', 'tr', 'en']) test(`${lang}: at normal text size the farm code is on one line, inside its card`, async ({ page }) => {
  await fixCode(page, CODE);
  await open(page, lang);
  await askCode(page);
  await enterCode(page);
  await expect(page.getByTestId('farm-id')).toContainText(CODE);
  for (const [zoom, widths] of Object.entries(onOneLine)) {
    await page.evaluate((z) => { document.documentElement.style.fontSize = z; }, zoom);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 667 });
      await settled(page);
      const lines = await page.getByTestId('farm-id').evaluate((small, code) => {
        const walker = document.createTreeWalker(small, NodeFilter.SHOW_TEXT);
        const tops = new Set<number>();
        for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
          if (!code.includes(node.data)) continue;                       // the pieces of the code only, not the label
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const r of range.getClientRects()) if (r.width > 0) tops.add(Math.round(r.top));
        }
        return tops.size;
      }, CODE);
      expect.soft(lines, `${zoom}, ${width} px: lines of the code`).toBe(1);
      await expect.soft(page.locator('[data-testid="farm-id"] .farm-code.whole'), `${zoom}, ${width} px: kept whole`).toHaveCount(1);   // also in en, where the plain text often fits by itself
      expect.soft(await broken(page, 'signed-in'), `${zoom}, ${width} px`).toEqual([]);
    }
  }
});

const LABEL: Record<string, string> = { el: 'Κωδικός κτήματος', tr: 'Çiftlik kodu', en: 'Farm code', hi: 'Κωδικός κτήματος' };

/** bekçi #1479 (round 1): where the code does not fit, the card must be exactly as tall as with the code as plain text (as before). The first code is a wide one. */
for (const code of ['5e302544-387b-4975-9057-905665290b81', CODE]) for (const lang of ['el', 'tr', 'en', 'hi']) test(`${lang}, code ${code.slice(0, 4)}: the card is never taller than with the code as plain text`, async ({ page }) => {
  test.slow();
  await fixCode(page, code);
  await open(page, lang);                                        // open() sets the language on every load: it cannot be switched afterwards
  await askCode(page);
  await enterCode(page);
  await expect(page.getByTestId('farm-id')).toContainText(`${LABEL[lang]}: ${code}`);
  const card = page.getByTestId('signed-in');
  const height = () => card.evaluate((c) => c.getBoundingClientRect().height);
  for (const [size, sun] of [['100%', false], ['112.5%', false], ['112.5%', true]] as const) {   // Daylight is 100 % text × 1.125
    await page.evaluate(([z, s]) => { document.documentElement.style.fontSize = z; if (s) document.documentElement.dataset.sun = ''; else delete document.documentElement.dataset.sun; }, [size, sun] as const);
    for (const width of [320, 360, 370, 374, 375, 390, 408, 410, 412, 415, 430, 440]) {
      await page.setViewportSize({ width, height: 667 });
      await settled(page);
      const now = await height();
      const plain = await page.addStyleTag({ content: '.farm-code { display:inline !important; margin:0 !important; white-space:normal !important; }' });
      const before = await height();
      await plain.evaluate((el) => (el as Element).remove());
      expect.soft(now, `${size}${sun ? ' Daylight' : ''}, ${width} px`).toBeLessThanOrEqual(before + 0.5);
    }
  }
});

/** bekçi #1479 (round 2): a backup restored on an empty phone changes the farm code while the card is on screen. The code is measured again, without any change of size. */
test('a narrow farm code replaced by a wide one (restore) stays inside the card', async ({ page }) => {
  const narrow = 'eeeeeeee-eeee-4eee-beee-eeeeeeeeeeee', wide = 'dddddddd-dddd-4ddd-bddd-dddddddddddd';
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { errors: string[] }).errors = seen;
    window.addEventListener('error', (e) => seen.push(e.message));       // «ResizeObserver loop …» arrives here
  });
  await fixCode(page, narrow);
  await open(page, 'el');
  await askCode(page);
  await enterCode(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Εξαγωγή αντιγράφου' }).click();
  const path = test.info().outputPath('backup.json');
  await (await download).saveAs(path);
  await page.getByTestId('backup-confirm-yes').click();
  const whole = page.locator('[data-testid="farm-id"] .farm-code.whole');
  let width = 340;                                          // the narrowest phone that keeps the narrow code whole: there is no room for a wider one
  for (; width <= 440; width++) {
    await page.setViewportSize({ width, height: 667 });
    await settled(page);
    if (await whole.count()) break;
  }
  await expect(whole).toHaveCount(1);
  const file = readFileSync(path, 'utf8').replaceAll(narrow, wide);
  await page.locator('input[type=file]').setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from(file) });
  await expect(page.getByTestId('farm-id')).toContainText(wide);
  await settled(page);
  const gap = await page.getByTestId('farm-id').evaluate((small) => {
    const card = small.closest('[data-testid="signed-in"]')!.getBoundingClientRect();
    return card.right - Math.max(...[...small.querySelector('.farm-code')!.getClientRects()].map((r) => r.right));
  });
  expect(gap, `${width} px: from the code to the card's outer edge`).toBeGreaterThanOrEqual(4);
  expect(await broken(page, 'signed-in'), `${width} px`).toEqual([]);
  for (const w of [440, 320, 375, 360]) { await page.setViewportSize({ width: w, height: 667 }); await settled(page); }
  expect(await page.evaluate(() => (window as unknown as { errors: string[] }).errors)).toEqual([]);
});

for (const zoom of ['100%', '200%']) test(`an address wider than the card is broken, never pushed past the edge (${zoom} text)`, async ({ page }) => {
  const long = 'konstantinos.papadimitrakopoulos@agrotikos-synetairismos-megaron.example.org';
  await open(page, 'el', long);
  await askCode(page, long);
  await page.setViewportSize({ width: 320, height: 667 });
  await page.evaluate((z) => { document.documentElement.style.fontSize = z; }, zoom);
  const past = async (testid: string) => (await broken(page, testid)).filter((x) => !x.startsWith('split'));   // a split is expected here
  expect(await past('sign-in'), 'waiting for the code').toEqual([]);
  await enterCode(page);
  expect(await past('signed-in'), 'signed in').toEqual([]);
});
