import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { closeCutList, openCutList } from './helpers/cut-list';

// Preview «B» of Σήμερα (?today=b, 2 Dec 2026 council): the first screen at 320/375/390/430 px. Safety items stay inside the first 755 px, the order and job rows too (375 and wider), nothing overlaps,
// no «λείπουν» total, and a field under re-entry never reads «ελεύθερη». The old layout (no query) is untouched: the rest of the suite covers it.
const AFTERNOON = '2026-11-20T10:30:00Z';   // 12:30 in Athens
const FOLD = 755;

const MORNING = '2026-11-20T05:00:00Z';   // 07:00 in Athens
type L = 'el' | 'tr' | 'en';
const WORDS: Record<L, { ordersTomorrow: string; ordersToday: string; loads: string; add: string; today: string; tomorrow: string }> = {
  el: { ordersTomorrow: 'είδη με παραγγελία για αύριο', ordersToday: 'είδη με παραγγελία για σήμερα', loads: 'Φόρτωση σήμερα', add: 'Καταγραφή', today: 'Σήμερα φεύγουν', tomorrow: 'Αύριο φεύγουν' },
  tr: { ordersTomorrow: 'yarın için siparişli ürün', ordersToday: 'bugün için siparişli ürün', loads: 'Bugünkü yükleme', add: 'Kayıt', today: 'Bugün çıkanlar', tomorrow: 'Yarın çıkacaklar' },
  en: { ordersTomorrow: 'crops ordered for tomorrow', ordersToday: 'crops ordered for today', loads: 'Today’s loading', add: 'Record', today: 'Leaving today', tomorrow: 'Leaving tomorrow' },
};

async function seasonDemoB(page: Page, width: number, l: L = 'el', at: string = AFTERNOON): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.clock.setFixedTime(new Date(at));
  await page.addInitScript((x) => { try { localStorage.setItem('lang', x); } catch { /* ignore */ } }, l);
  await page.goto('/?today=b');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('b-ledger')).toBeVisible();
  await expect(page.getByTestId('b-orders')).toContainText(at === AFTERNOON ? WORDS[l].ordersTomorrow : WORDS[l].ordersToday);   // the loads have been read, in the chosen language
  await expect(page.getByTestId('cut-today')).toBeVisible();
}
type Box = { x: number; y: number; width: number; height: number };
const boxes = async (page: Page, sel: string): Promise<Box[]> => page.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; }));
const bottoms = (bs: Box[]): number[] => bs.map((b) => b.y + b.height);
const meet = (a: Box, b: Box): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const l of ['el', 'tr', 'en'] as const) for (const width of [320, 375, 390, 430]) {
  test(`B first screen at ${width} px (${l}): safety inside ${FOLD}, no overlap, no «λείπουν» total`, async ({ page }) => {
    await seasonDemoB(page, width, l);
    for (const [name, sel] of [['REI lines', '[data-safety="rei"]'], ['unknown rows', '[data-safety="unknown"]'], ['held count', '[data-testid="b-held"]'], ...(width >= 375 ? [['weather numbers', '[data-testid="b-weather"]'] as const] : [])] as const) {   // at 320 the weather row starts inside the fold but its second line ends at ~807 px (reported in the PR)
      const b = await boxes(page, sel);
      expect(b.length, `${name} are on the page`).toBeGreaterThan(0);
      expect(Math.max(...bottoms(b)), `${name} end inside ${FOLD} px`).toBeLessThanOrEqual(FOLD);
    }
    if (width >= 375) for (const id of ['b-orders', 'b-jobs']) expect(Math.max(...bottoms(await boxes(page, `[data-testid="${id}"]`))), `${id} inside ${FOLD} px`).toBeLessThanOrEqual(FOLD);
    // no overlap between the first-screen blocks, no sideways scroll
    const blocks = [...await boxes(page, '[data-testid="b-rei"]'), ...await boxes(page, '[data-testid="b-unknown-group"]'), ...await boxes(page, '[data-testid="b-ledger"] > *'), ...await boxes(page, '.b-pair > *'), ...await boxes(page, '[data-testid="b-weather"]')];
    for (let i = 0; i < blocks.length; i += 1) for (let j = i + 1; j < blocks.length; j += 1) expect(meet(blocks[i]!, blocks[j]!), `blocks ${i} and ${j} overlap`).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll').toBe(true);
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/λείπ(ουν|ει)/);
    await expect(page.getByTestId('quick-open')).toBeHidden();   // nothing floats over Σήμερα in this preview
    await expect(page.getByTestId('b-held')).toContainText(/\d{2}:\d{2}/);   // the first wait end carries its time
  });
}

test('B: a planting on Πευκάκια (re-entry line) is never «ελεύθερη»; the numbers come with their rows', async ({ page }) => {
  await seasonDemoB(page, 375);
  await expect(page.locator('[data-testid="b-rei"]', { hasText: 'Πευκάκια' })).toHaveCount(1);
  const rows = (await openCutList(page)).getByTestId('cut').filter({ hasText: 'Πευκάκια' });
  expect(await rows.count()).toBeGreaterThan(0);
  expect(await rows.allInnerTexts()).not.toEqual(expect.arrayContaining([expect.stringMatching(/ελεύθερ/i)]));
  await closeCutList(page);
  // hata-67 / council Q2: the number is the count of ordered crop types; the line under it is names only
  const orders = await page.getByTestId('b-orders').innerText();
  expect(orders).toMatch(/^\d+\s*είδη με παραγγελία για αύριο/);
  expect(orders).not.toMatch(/στην αποθήκη|κόπηκαν|λείπ/);
  const sub = (await page.getByTestId('b-orders').locator('.b-m').innerText()).replace(/Φορτώσεις σήμερα που δεν έχουν σημειωθεί: \d+/, '').replace(/και \d+ ακόμα/, '');
  expect(sub, 'names only: no digit outside «και N ακόμα» and the unmarked-loads count').not.toMatch(/\d/);
  expect(orders).toContain('Δεν κόβονται:');   // Demo has crops that cannot be cut: they are named
  expect(orders).toContain('Ρόκα');
  // the number keeps ONE meaning: the same ordered crop types, with or without a noCut crop, as the board's rows
  const n = Number(orders.match(/^\d+/)![0]);
  await page.getByTestId('b-orders').click();
  await expect(page.getByTestId('tomorrow-row')).toHaveCount(n);
});

test('B: «Φόρτωση σήμερα» opens the loads sheet, «Καταγραφή» the quick-add list, an unknown row the wait sheet', async ({ page }) => {
  await seasonDemoB(page, 375);
  await page.getByTestId('b-loads').click();
  await expect(page.getByTestId('sheet-loads')).toBeVisible();
  await page.getByTestId('sheet-close').first().click();
  await page.getByTestId('b-add').click();
  await expect(page.getByTestId('quick-menu')).toBeVisible();
  await expect(page.getByTestId('quick-harvest')).toBeVisible();
  await page.getByTestId('sheet-close').first().click();
  await page.getByTestId('b-unknown').first().click();
  await expect(page.locator('[data-testid^="sheet-"]').first()).toBeVisible();
});

const focusedId = (page: Page): Promise<string | null> => page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? null);

for (const l of ['el', 'tr', 'en'] as const) for (const width of [320, 375, 390, 430]) {
  test(`B add button at ${width} px (${l}): has its name, a 44 px target, opens the shared add list directly, Close and Escape return the focus to it`, async ({ page }) => {
    await seasonDemoB(page, width, l);
    const add = page.getByRole('button', { name: WORDS[l].add, exact: true });
    await expect(add).toHaveCount(1);
    await expect(add).toHaveAttribute('data-testid', 'b-add');
    const box = (await add.boundingBox())!;
    expect(box.width, 'target width').toBeGreaterThanOrEqual(44);
    expect(box.height, 'target height').toBeGreaterThanOrEqual(44);
    await expect(page.getByTestId('quick-open')).toBeHidden();   // the old «＋» stays hidden: the list is opened without clicking it
    let oldPlusClicks = 0;
    await page.evaluate(() => { document.querySelector('[data-testid="quick-open"]')?.addEventListener('click', () => { (window as unknown as { __oldPlus: number }).__oldPlus = ((window as unknown as { __oldPlus?: number }).__oldPlus ?? 0) + 1; }); });
    await add.click();
    await expect(page.getByTestId('quick-menu')).toBeVisible();
    oldPlusClicks = await page.evaluate(() => (window as unknown as { __oldPlus?: number }).__oldPlus ?? 0);
    expect(oldPlusClicks, 'the hidden old button is not clicked behind the scenes').toBe(0);
    for (const id of ['quick-spray', 'quick-harvest', 'quick-observe', 'quick-job']) await expect(page.getByTestId(id)).toBeVisible();   // the same four rows as the old «＋»
    await page.getByTestId('sheet-close').first().click();
    await expect(page.getByTestId('quick-menu')).toHaveCount(0);
    expect(await focusedId(page), 'Close returns the focus to the button that opened the list').toBe('b-add');
    await add.click();
    await expect(page.getByTestId('quick-menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('quick-menu')).toHaveCount(0);
    expect(await focusedId(page), 'Escape returns the focus to the same button').toBe('b-add');
    await page.getByTestId('b-add').click();   // and it opens again (the list is not stuck open or shut)
    await expect(page.getByTestId('quick-menu')).toBeVisible();
    await page.getByTestId('quick-harvest').click();   // a row of the list reaches the same harvest form as the old «＋»
    await expect(page.getByTestId('quick-menu')).toHaveCount(0);
  });
}

// pe-4: the label and the day that opens say the same day. «Φόρτωση σήμερα» opens TODAY's board at 12:30 (before, it opened the clock's day, tomorrow, under a label that said today); the orders row, which says «για αύριο», opens tomorrow's.
for (const [at, name] of [[AFTERNOON, '12:30'], [MORNING, '07:00']] as const) for (const l of ['el', 'tr', 'en'] as const) {
  test(`B loads at ${name} (${l}): «${WORDS[l].loads}» opens today's board; the orders row opens the day it names`, async ({ page }) => {
    await seasonDemoB(page, 375, l, at);
    await expect(page.getByTestId('b-loads')).toContainText(WORDS[l].loads);
    await page.getByTestId('b-loads').click();
    const sheet = page.getByTestId('sheet-loads');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('heading', { name: WORDS[l].today })).toBeVisible();
    await expect(sheet.getByTestId('loads-day-today')).toHaveAttribute('aria-pressed', 'true');
    await expect(sheet.getByTestId('loads-day-tomorrow')).toHaveAttribute('aria-pressed', 'false');
    await page.goBack();   // the sheet has its own history entry: Back closes it and the focus returns to the button
    await expect(sheet).toHaveCount(0);
    expect(await focusedId(page), 'Back returns the focus to «' + WORDS[l].loads + '»').toBe('b-loads');
    await page.getByTestId('b-orders').click();   // the row says tomorrow after 12:00 and today before: it opens the day it names
    await expect(page.getByTestId('sheet-loads').getByRole('heading', { name: at === AFTERNOON ? WORDS[l].tomorrow : WORDS[l].today })).toBeVisible();
  });
}

// pe-4: many warnings. Every REI line is on the page (never behind a tap, never capped); unknown waits show three rows and then a «+N» row that opens all of them.
async function unsignAllLabels(page: Page): Promise<void> {
  await expect(page, 'the address names Σήμερα before the reload (App.tsx writes it in an effect, a render after the tab is drawn): a reload before that comes back on the previous tab').toHaveURL(/#\/demo\/today$/);
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => { const tx = o.result.transaction(['label_uses'], 'readwrite'); const st = tx.objectStore('label_uses'); const g = st.getAll(); g.onsuccess = () => { for (const r of g.result as Array<Record<string, unknown>>) st.put({ ...r, sign_off: null }); }; tx.oncomplete = () => ok(); };
  }));
  await page.reload();
  await expect(page.getByTestId('b-ledger')).toBeVisible();
}
for (const l of ['el', 'tr', 'en'] as const) for (const width of [320, 375, 430]) {
  test(`B with many unknown waits at ${width} px (${l}): every REI line is visible, three unknown rows, «+N» opens the rest`, async ({ page }) => {
    await seasonDemoB(page, width, l);
    await unsignAllLabels(page);
    const rei = page.getByTestId('b-rei');
    // The old layout's lines (hidden here) come from the same function: B must show exactly as many. The old screen and B are two render trees that read their tables on their own, so right after a reload the old lines can still be 0 for a moment: wait for them, never read them once.
    const oldLines = page.locator('[data-testid="rei-line"]');
    await expect.poll(() => oldLines.count(), { message: 'the fixture has a re-entry line' }).toBeGreaterThan(0);
    await expect.poll(async () => (await rei.count()) - (await oldLines.count()), { message: 'B shows exactly as many REI lines as the old layout' }).toBe(0);
    const old = await oldLines.count();
    await expect(rei).toHaveCount(old);
    for (let i = 0; i < old; i += 1) { await expect(rei.nth(i)).toBeVisible(); await expect(rei.nth(i)).toBeInViewport(); }
    expect(Math.max(...bottoms(await boxes(page, '[data-safety="rei"]'))), 'REI lines end inside the fold').toBeLessThanOrEqual(FOLD);
    await expect(page.getByTestId('b-unknown')).toHaveCount(3);   // the cap
    const more = page.getByTestId('b-unknown-more');
    await expect(more).toHaveCount(1);
    await expect(more).toBeInViewport();
    expect(Math.max(...bottoms(await boxes(page, '[data-testid="b-unknown-more"]'))), '«+N» ends inside the fold').toBeLessThanOrEqual(FOLD);
    expect((await more.boundingBox())!.height, '«+N» is a 44 px target').toBeGreaterThanOrEqual(44);
    const n = Number((await more.innerText()).replace(/\D/g, ''));
    expect(n).toBeGreaterThan(0);
    expect(await more.getAttribute('aria-label')).toContain(String(n));
    await more.click();
    await expect(page.getByTestId('sheet-cut')).toBeVisible();   // the sheet that lists every planting with its wait
    await expect(page.getByTestId('sheet-cut').getByTestId('sheet-group').last().locator('button'), 'the last group is the unknown waits: the three shown rows and the N more, none lost').toHaveCount(3 + n);
  });
}

test('without ?today=b the old Σήμερα is drawn (the switch is off)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('conditions')).toBeVisible();
  await expect(page.getByTestId('b-ledger')).toHaveCount(0);
});
