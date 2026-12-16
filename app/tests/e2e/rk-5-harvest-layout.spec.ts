import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { Count } from './helpers/tap-count';

// rk-5 (Bora, 2026-12-13, PRODUCT RECOVERY MODE): the harvest form. Measured on main: the locked chips («Σέσκουλα έως Σάβ 21 Νοε, 09:00») broke into 3-5 lines at half a row, the lock was 16 px, and the free chips were
// mixed in between them, so «which planting can be cut» was not readable at a glance; opened from «Κοπή» the chosen planting and the crate counter sat at ~1127 px. This spec measures the same season Demo at the same fixed
// clock at 320 / 375 / 390 / 430 px (RK_PHASE=before|after also writes the pictures to docs/design/v2/shots/) and holds the new layout: free chips first, the locked ones below under the heading that was already there
// (each lock and its date on a line of its own), a chosen-from-«Κοπή» planting that folds the list shut so the planting and the counter are in the first screen, and the planting and the field told apart (hata-166).
// The gate itself is not touched here: a locked planting still cannot be saved (dv-24, hata-50, harvest.spec keep proving that).
test.describe.configure({ retries: 0 });
test.use({ serviceWorkers: 'block' });
const WIDTHS = [320, 375, 390, 430];
const PHASE = process.env.RK_PHASE;   // 'before' | 'after': also write the pictures
const SHOTS = new URL('../../../docs/design/v2/shots/', import.meta.url).pathname;

async function seasonDemo(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'today');
  await expect(page.getByTestId('cut-today')).toBeVisible();
}
const shot = async (page: Page, name: string): Promise<void> => {
  if (!PHASE) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${SHOTS}${name}-${PHASE}.png`, fullPage: true });
};

for (const width of WIDTHS) {
  test(`owner form ${width} px: free chips first, locked chips below with the lock and the date on a line of their own`, async ({ page }) => {
    await seasonDemo(page, width);
    await page.getByTestId('harvest-open').click();
    await expect(page.getByTestId('harvest-chip').first()).toBeVisible();
    const m = await page.evaluate(() => {
      const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="harvest-chip"]')].filter((c) => !c.disabled);   // planned chips are disabled and have no lock: not part of this
      return {
        height: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
        chips: chips.map((c) => {
          const r = c.getBoundingClientRect(); const lock = c.querySelector('svg[data-icon="lock"]'); const mark = c.querySelector<HTMLElement>('[data-mark]'); const name = c.querySelector<HTMLElement>('b');
          const lines = (e: HTMLElement | null) => (e ? Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) : 0);
          return { text: c.innerText.replace(/\s+/g, ' '), top: Math.round(r.top + scrollY), h: Math.round(r.height), locked: lock !== null, lock: lock ? Math.round(lock.getBoundingClientRect().width) : 0, markLines: lines(mark), nameLines: lines(name),
            markBelowName: mark !== null && name !== null && mark.getBoundingClientRect().top >= name.getBoundingClientRect().bottom - 1, markInside: mark !== null && mark.getBoundingClientRect().right <= r.right && mark.getBoundingClientRect().left >= r.left };
        }),
      };
    });
    console.log(`RK5 owner ${width} height=${m.height} chips=${JSON.stringify(m.chips.map((c) => [c.locked ? 'L' : 'F', c.top, c.h, c.lock, c.markLines]))}`);
    await shot(page, `rk-5-harvest-${width}`);
    const free = m.chips.filter((c) => !c.locked); const locked = m.chips.filter((c) => c.locked);
    expect(free.length, 'the season Demo has free plantings').toBeGreaterThan(0);
    expect(locked.length, 'the season Demo has locked plantings').toBeGreaterThan(0);
    expect(Math.max(...free.map((c) => c.top)), 'every free chip is above every locked chip').toBeLessThan(Math.min(...locked.map((c) => c.top)));
    for (const c of locked) {
      expect(c.lock, `${c.text}: the lock is drawn at a readable size`).toBeGreaterThanOrEqual(20);
      expect(c.markBelowName, `${c.text}: the date has its own line under the crop`).toBe(true);
      expect(c.markInside, `${c.text}: the date stays inside the chip`).toBe(true);
      expect(c.nameLines, `${c.text}: the crop and its field read on one line (two at 320 px)`).toBeLessThanOrEqual(width < 360 ? 2 : 1);
      expect(c.markLines, `${c.text}: the lock line is at most two lines`).toBeLessThanOrEqual(2);
      expect(c.h, `${c.text}: a locked chip is a short row, not a block`).toBeLessThanOrEqual(104);
    }
  });

  test(`«Κοπή» ${width} px: the chosen planting and the crate counter are in the first screen and the list is folded shut`, async ({ page }) => {
    await seasonDemo(page, width);
    const row = page.locator('[data-testid="cut"][data-state="free"]').first();
    const crop = (await row.locator('.field-head strong').innerText()).trim();
    const parcel = (await row.locator('.field-head .muted').innerText()).trim();
    const c = new Count(page);
    await c.tap(page.getByTestId('cut-harvest').first());
    await expect(page.getByTestId('harvest-save')).toBeVisible();
    await expect(page.getByTestId('harvest-chosen')).toBeVisible();   // «Κοπή» chooses the planting once the form has read its tables (WebKit is slower than Chromium to get there)
    const at = await page.evaluate(() => {
      const box = (id: string) => { const e = document.querySelector<HTMLElement>(`[data-testid="${id}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY) }; };
      return { chosen: box('harvest-chosen'), crates: box('harvest-crates'), chips: [...document.querySelectorAll<HTMLElement>('[data-testid="harvest-chip"]')].filter((e) => e.checkVisibility()).length, inner: innerHeight };
    });
    console.log(`RK5 cut ${width} chosen=${JSON.stringify(at.chosen)} crates=${JSON.stringify(at.crates)} visibleChips=${at.chips}`);
    await shot(page, `rk-5-harvest-cut-${width}`);
    expect(at.chosen, 'the chosen planting is drawn').not.toBeNull();
    expect(at.chosen!.bottom, 'the chosen planting is in the first screen').toBeLessThanOrEqual(at.inner);
    expect(at.crates!.bottom, 'the crate counter is in the first screen').toBeLessThanOrEqual(at.inner);
    expect(at.chips, 'the chip list is folded shut while the planting came from «Κοπή»').toBe(0);
    await expect(page.locator('[data-testid="harvest-chip"][aria-pressed="true"]'), 'exactly the planting that was cut is chosen (it is in the folded list)').toHaveCount(1);
    await page.getByTestId('harvest-chosen').click();      // the fold opens: the planting can still be changed, nothing is lost
    await expect(page.getByTestId('harvest-chip').first()).toBeVisible();
    await expect(page.locator('[data-testid="harvest-chip"][aria-pressed="true"]')).toHaveCount(1);
    expect(await page.getByTestId('harvest-chosen').innerText()).toContain(crop);
    expect(await page.getByTestId('harvest-chosen').innerText()).toContain(parcel);
  });
}

test('hata-166: the crop and its field are told apart in the chosen line (text and screen reader)', async ({ page }) => {
  await seasonDemo(page, 375);
  const row = page.locator('[data-testid="cut"][data-state="free"]').first();
  const crop = (await row.locator('.field-head strong').innerText()).trim();
  const parcel = (await row.locator('.field-head .muted').innerText()).trim();
  await page.getByTestId('cut-harvest').first().click();
  const chosen = page.getByTestId('harvest-chosen');
  await expect(chosen).toContainText(crop);
  const text = (await chosen.textContent()) ?? '';
  expect(text, 'no crop glued to its field').not.toContain(crop + parcel);
  expect(text, 'a space or a dot between them').toMatch(new RegExp(`${crop}[\\s·]+${parcel}`));
  expect(await chosen.innerText(), 'drawn on two lines or with a dot between').toMatch(new RegExp(`${crop}(\\s*·\\s*|\\n+)${parcel}`));
});

// no layout shift: the first frame in which the chips are drawn from «Κοπή» is already folded (the list is never drawn open for one frame and then shut). A MutationObserver sees every commit; a chip counts when it is visible.
test('«Κοπή»: the list is never drawn open before it folds (no layout shift)', async ({ page }) => {
  await page.addInitScript(`(() => {
    window.__open = []; const snap = () => { const chips = [...document.querySelectorAll('[data-testid="harvest-chip"]')]; if (chips.length) window.__open.push(chips.filter((c) => c.checkVisibility()).length); };
    new MutationObserver(snap).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  })();`);
  await seasonDemo(page, 375);
  await page.getByTestId('cut-harvest').first().click();
  await expect(page.getByTestId('harvest-chosen')).toBeVisible();
  let last = -1;   // no time window: wait until the observer has recorded the same number of pictures on two reads in a row
  await expect.poll(async () => { const n = await page.evaluate(() => (window as unknown as { __open: number[] }).__open.length); const same = n === last; last = n; return same; }, { intervals: [150] }).toBe(true);
  const seen = await page.evaluate(() => (window as unknown as { __open: number[] }).__open);
  expect(seen.length, 'the chips were drawn').toBeGreaterThan(0);
  expect(seen, `visible chips in every picture: ${seen.join(',')}`).toEqual(seen.map(() => 0));
});
