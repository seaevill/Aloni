import { expect, test, type Locator, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// rk-1 (4b-3): before the planting rows leave Σήμερα (Bora's decision, 2026-12-22), the «Λίστα κοπής» sheet must say everything those rows say. Every check reads Σήμερα and asks the sheet for the same thing;
// nothing on Σήμερα changes in this slice. Fixtures as in fab-keep-guard.spec.ts: the season Demo with one late and one manual-label spraying ('signed'), or with every label unsigned ('unsigned').
const AFTERNOON = '2026-11-20T10:30:00Z';
const SPRAY_LATE = '55a212bd-f5e8-5cd1-86b2-ed140a7b91e2';     // ends the wait of Σέσκουλα (Μεγάλος Κάμπος)
const SPRAY_MANUAL = '68d20f88-3363-58cb-b5b8-7031fe66303e';   // ends the wait of Σπανάκι (Πευκάκια)
type Fixture = 'signed' | 'unsigned';

async function load(page: Page, fixture: Fixture, width = 375): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.clock.setFixedTime(new Date(AFTERNOON));
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await page.evaluate(([fx, late, manual]) => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const store = fx === 'unsigned' ? 'label_uses' : 'job_spray'; const tx = o.result.transaction([store], 'readwrite'); const st = tx.objectStore(store); const g = st.getAll();
      g.onsuccess = () => {
        for (const r of g.result as Array<Record<string, unknown>>) {
          if (fx === 'unsigned') st.put({ ...r, sign_off: null });
          else if (r.id === late) st.put({ ...r, flags: [...(Array.isArray(r.flags) ? r.flags : []), 'late_entry'] });
          else if (r.id === manual) st.put({ ...r, phi_source: 'manual' });
        }
      };
      tx.oncomplete = () => ok();
    };
  }), [fixture, SPRAY_LATE, SPRAY_MANUAL] as const);
  await page.reload();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('urgent')).toBeAttached();
}

const openList = async (page: Page): Promise<Locator> => {
  await page.getByTestId('num-cut').click();
  const sheet = page.getByTestId('sheet-cut');
  await expect(sheet.getByTestId('sheet-group').first()).toBeVisible();
  return sheet;
};

/** What every planting row under `root` says, keyed by «crop|field», in a fixed order. `textContent`, so a closed fold reads the same as an open one. */
const rowsOf = (root: Locator) => root.locator('[data-testid="cut"]').evaluateAll((els) => els.map((e) => {
  const q = (s: string) => e.querySelector(s); const txt = (s: string) => q(s)?.textContent ?? '';
  return {
    key: `${txt('.field-head strong')}|${txt('.field-head .muted')}`,
    state: e.getAttribute('data-state'),
    chip: txt('[data-testid="cut-line"]'),
    ring: q('[data-testid="wait-ring"]')?.outerHTML ?? '',
    art: q('.cut-art') !== null,
    last: txt('[data-testid="cut-last"]'),
    manual: txt('[data-testid="cut-source-manual"]'),
    late: txt('[data-testid="cut-late"]'),
  };
}).sort((a, b) => a.key.localeCompare(b.key)));
type Said = Awaited<ReturnType<typeof rowsOf>>[number];

async function both(page: Page, fixture: Fixture, width = 375): Promise<{ today: Said[]; sheet: Said[] }> {
  await load(page, fixture, width);
  const today = await rowsOf(page.getByTestId('cut-today'));
  expect(today.length, 'Σήμερα has rows').toBeGreaterThan(0);
  const sheet = await rowsOf(await openList(page));
  return { today, sheet };
}
const pick = <K extends keyof Said>(rows: Said[], k: K) => rows.map((r) => [r.key, r[k]] as const);

const FIELDS: Array<[keyof Said, string, Fixture]> = [
  ['chip', 'the status chip (with the clock time of the wait, the re-entry wording, «Λείπει αναμονή»)', 'signed'],
  ['chip', 'the status chip when every label is unsigned', 'unsigned'],
  ['state', 'free / waiting / unknown', 'signed'],
  ['ring', 'the wait ring (days left, percent)', 'signed'],
  ['art', 'the crop drawing', 'signed'],
  ['last', 'the last cut and its crates', 'signed'],
  ['manual', 'the «owner typed this from the label» source line', 'signed'],
  ['late', 'the late-entry mark', 'signed'],
];
for (const [field, what, fixture] of FIELDS) {
  test(`parity, ${fixture}: the sheet says ${what}`, async ({ page }) => {
    const { today, sheet } = await both(page, fixture);
    if (fixture === 'signed') expect(today.some((r) => r[field] !== '' && r[field] !== false && r[field] !== null), 'the fixture renders it on Σήμερα').toBe(true);
    expect(pick(sheet, field)).toEqual(pick(today, field));
  });
}

test('parity: the label source line, the held/unknown count and the fields without a planting are in the sheet', async ({ page }) => {
  await load(page, 'signed');
  const said = async (root: Locator) => ({
    source: await root.getByTestId('cut-source').allTextContents(),
    held: await root.getByTestId('today-held').allTextContents(),
    empty: await root.getByTestId('cut-empty').allTextContents(),
  });
  const today = await said(page.getByTestId('cut-today'));
  expect([today.source.length, today.held.length, today.empty.length], 'the fixture renders all three').toEqual([1, 1, 1]);
  const sheet = await said(await openList(page));
  expect(sheet).toEqual(today);
});

test('the label source line sits under the «Σε αναμονή» heading, with the rows it speaks of', async ({ page }) => {
  await load(page, 'signed');
  const sheet = await openList(page);
  await expect(sheet.getByTestId('sheet-group').filter({ has: page.locator('h3', { hasText: 'Σε αναμονή' }) }).getByTestId('cut-source')).toHaveCount(1);
});

test('when the harvest log cannot be read the sheet says so (never a silent missing «last cut»); «Κοπή» stays', async ({ page }) => {
  // the browser refuses every read of job_harvest, from the test side only (as rk-1-cut-sheet-harvest.spec.ts does for job_spray)
  await page.addInitScript(() => {
    for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]] as const) {
      const p = proto as unknown as Record<string, (...a: unknown[]) => unknown>;
      for (const m of names) { const orig = p[m]!; p[m] = function (this: { objectStore?: { name: string }; name: string }, ...a: unknown[]) { if (sessionStorage.getItem('__breakRead') === '1' && (this.objectStore ?? this).name === 'job_harvest') throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, a); }; }
    }
  });
  await load(page, 'signed');
  let sheet = await openList(page);
  await expect(sheet.getByTestId('cut-last').first(), 'control: readable, the sheet says the last cut').toBeVisible();
  await expect(sheet.getByTestId('sheet-unreadable-read')).toHaveCount(0);
  await page.getByTestId('sheet-close').click();
  await page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));
  await page.reload();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  sheet = await openList(page);
  await expect(sheet.getByTestId('sheet-unreadable-read')).toBeVisible();
  await expect(sheet.getByTestId('cut-last')).toHaveCount(0);
  expect(await sheet.getByTestId('sheet-cut-harvest').count(), 'the free rows still record a cut: the harvest log is not part of the gate').toBeGreaterThan(0);
});

test('a waiting planting in the sheet opens its wait explanation; a free one opens its crop', async ({ page }) => {
  await load(page, 'signed');
  let sheet = await openList(page);
  await sheet.locator('[data-testid="cut"][data-state="from"]').first().click();
  await expect(page.getByTestId('sheet-wait')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  sheet = await openList(page);
  await sheet.locator('[data-testid="cut"][data-state="free"]').first().click();
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
});

test('an unknown planting in the sheet opens the explanation of why it is unknown', async ({ page }) => {
  await load(page, 'unsigned');
  const sheet = await openList(page);
  await sheet.locator('[data-testid="cut"][data-state="unknown"]').first().click();
  await expect(page.getByTestId('sheet-wait').getByTestId('sheet-why').first()).toBeVisible();
});

test('escape attempt: no held or unknown row of the sheet reads «ελεύθερη», carries the calm badge or has a «Κοπή» button', async ({ page }) => {
  await load(page, 'unsigned');
  const sheet = await openList(page);
  const held = sheet.locator('[data-testid="cut"]:not([data-state="free"])');
  expect(await held.count()).toBeGreaterThan(0);
  for (const row of await held.all()) {
    await expect(row.getByTestId('cut-line')).not.toContainText('ελεύθερη');
    expect(await row.locator('.ds-chip-ready').count()).toBe(0);
    expect(await row.locator('xpath=..').getByTestId('sheet-cut-harvest').count()).toBe(0);
  }
});

// rk-1 (4c-1): the other tests now read the rows in the sheet, so until the rows leave Σήμερα this pins what only Σήμερα's rows have: their own «Κοπή» buttons and row taps. Goes with those rows.
test('while the rows are still on Σήμερα: only its free rows have «Κοπή» (same names as in the sheet), a waiting one opens its wait, a free one its crop', async ({ page }) => {
  await load(page, 'signed');
  const block = page.getByTestId('cut-today');
  const free = block.locator('[data-testid="cut"][data-state="free"]');
  const names = (root: Locator, id: string) => root.getByTestId(id).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? '').sort());
  await expect(block.getByTestId('cut-harvest')).toHaveCount(await free.count());
  await expect(block.locator('.cut-row > [data-testid="cut"]:not([data-state="free"])')).toHaveCount(0);
  const onToday = await names(block, 'cut-harvest');
  expect(onToday.length).toBeGreaterThan(0);
  expect(await names(await openList(page), 'sheet-cut-harvest')).toEqual(onToday);
  await page.getByTestId('sheet-close').click();
  await free.first().click();
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await page.getByTestId('today-held').click();
  await block.locator('[data-testid="cut"][data-state="from"]').first().click();
  await expect(page.getByTestId('sheet-wait')).toBeVisible();
});

for (const width of [320, 375]) {
  test(`the sheet with all its rows does not scroll sideways at ${width} px`, async ({ page }) => {
    await load(page, 'signed', width);
    const sheet = await openList(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const m = await sheet.evaluate((e) => ({ s: e.scrollWidth, c: e.clientWidth }));
    expect(m.s).toBeLessThanOrEqual(m.c);
  });
}
