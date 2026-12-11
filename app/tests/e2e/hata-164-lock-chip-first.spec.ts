import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings, openWorkerView } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';

// hata-164 (found by op-5, same class as hata-162): in Hindi a locked job's name and dose were in the first view while its lock chip (worker-lock) was under the bottom bar:
// the worker could read «spray this» without seeing «you may not». The lock chip is now the FIRST row of a locked card, so whenever any part of a locked job is visible, its lock state is visible too.
// Layout only: the chip's text, colours, the dose line value/format and the REI line are the other specs' business.
test.use({ serviceWorkers: 'block' });

const LAYOUTS = [[320, 568, 'el'], [320, 568, 'hi'], [375, 812, 'el'], [375, 812, 'hi'], [390, 844, 'el'], [390, 844, 'hi'], [430, 932, 'el'], [430, 932, 'hi']] as const;

const WORKERS = ['Ελένη', 'Θεόδωρος'] as const;   // the Demo workers whose jobs sit on a field under re-entry (Νίκος's first job is not locked)

async function firstView(page: Page, width: number, height: number, lng: 'el' | 'hi', worker: string = 'Θεόδωρος'): Promise<void> {
  await page.setViewportSize({ width, height });
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'more'); await openWorkerView(page); await page.getByRole('button', { name: worker }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  if (lng === 'hi') await pickWorkerLang(page, 'हिन्दी');
  await expect(page.getByTestId('worker-job').first()).toBeVisible();
  await expect(page.getByTestId('note-text')).toBeVisible();   // the notes box draws last
  await page.getByTestId('worker-data-ack').click();
  await expect(page.getByTestId('worker-data-ack')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
}

type Row = { n: number; name: [number, number]; dose: [number, number]; chip: [number, number] | null; done: [number, number]; bar: number; cw: number; sw: number };
/** Top/bottom (rounded px) of the parts of every job card, and the top of the bottom bar (the usable viewport ends there). */
const measure = (page: Page): Promise<Row[]> => page.evaluate(() => {
  const bar = document.querySelector('[data-testid="worker-actions"]')!.getBoundingClientRect().top;
  const r = (e: Element | null): [number, number] | null => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
  return [...document.querySelectorAll('[data-testid="worker-job"]')].map((c, n) => ({
    n, name: r(c.querySelector('[data-testid="worker-job-what"]'))!, dose: r(c.querySelector('[data-testid="worker-dose"]'))!, chip: r(c.querySelector('[data-testid="worker-lock"]')),
    done: r(c.querySelector('[data-testid="job-done"]'))!, bar: Math.round(bar), cw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth,
  }));
});

/** The rule: if any part of the name or the dose of a locked card is inside the usable viewport (above the bar), the whole lock chip is inside it too; and the chip is never below the name. */
function violations(rows: Row[]): string[] {
  const bad: string[] = [];
  for (const r of rows.filter((x) => x.chip !== null)) {
    const chip = r.chip!;
    if (chip[1] - chip[0] <= 0) bad.push(`job ${r.n}: lock chip has no height (hidden, e.g. display:none)`);
    for (const [what, [top, bottom]] of [['name', r.name], ['dose', r.dose]] as const) {
      const shown = top < r.bar && bottom > 0;
      if (shown && !(chip[0] >= 0 && chip[1] <= r.bar)) bad.push(`job ${r.n}: ${what} ${top}-${bottom} is visible but the lock chip ${chip[0]}-${chip[1]} is not whole above the bar at ${r.bar}`);
    }
    if (chip[0] > r.name[0]) bad.push(`job ${r.n}: lock chip ${chip[0]} is below the name ${r.name[0]}`);
    if (chip[0] > r.dose[0]) bad.push(`job ${r.n}: lock chip ${chip[0]} is below the dose ${r.dose[0]}`);
  }
  return bad;
}

for (const worker of WORKERS) for (const [width, height, lng] of LAYOUTS) {
  test(`${worker} ${lng} ${width}x${height}: a locked job whose name is visible shows its lock chip whole, above the name`, async ({ page }) => {
    test.setTimeout(90_000);
    await firstView(page, width, height, lng, worker);
    const rows = await measure(page);
    const locked = rows.filter((r) => r.chip !== null);
    expect(locked.length, 'the Demo day has at least one locked job').toBeGreaterThan(0);
    console.log(`HATA164 ${worker} ${lng} ${width}x${height} bar=${rows[0]!.bar} ` + rows.map((r) => `#${r.n}{chip:${r.chip?.join('-') ?? '-'} name:${r.name.join('-')} dose:${r.dose.join('-')} done:${r.done.join('-')}}`).join(' '));
    expect(violations(rows), JSON.stringify(rows)).toEqual([]);
    for (const chip of await page.getByTestId('worker-lock').all()) { await expect(chip).toBeVisible(); expect((await chip.boundingBox())!.height, 'the chip has a real height').toBeGreaterThan(0); }
    expect(rows[0]!.sw, 'no sideways overflow').toBeLessThanOrEqual(rows[0]!.cw);
    // unchanged: the chip still says the same lock (text present, Greek+Hindi pair per DECISIONS 2026-11-19 stays whatever it was), the dose text and its 17 px size
    await expect(page.getByTestId('worker-lock').first()).not.toHaveText('');
    expect(await page.getByTestId('worker-dose').first().evaluate((e) => getComputedStyle(e).fontSize)).toBe('17px');
  });
}

// escape attempt: the rule must catch a chip put back AFTER the dose (the old order) — it must not pass because it measures nothing
test('escape attempt: the chip moved back after the dose line is seen as a violation', async ({ page }) => {
  test.setTimeout(90_000);
  await firstView(page, 375, 812, 'hi');
  expect(violations(await measure(page)), 'clean first').toEqual([]);
  await page.getByTestId('worker-job').evaluateAll((cs) => { for (const c of cs) { const l = c.querySelector('[data-testid="worker-lock"]'); const d = c.querySelector('[data-testid="worker-dose"]'); if (l && d) d.after(l); } });
  expect(violations(await measure(page)).length, 'the old order is caught').toBeGreaterThan(0);
});

// escape attempt 2: a chip hidden with display:none has a zero-size box, which geometry alone counts as «inside»; the spec must still turn red
test('escape attempt: a lock chip hidden with display:none is a violation', async ({ page }) => {
  test.setTimeout(90_000);
  await firstView(page, 375, 812, 'hi');
  expect(violations(await measure(page)), 'clean first').toEqual([]);
  await page.getByTestId('worker-lock').evaluateAll((els) => { for (const e of els) (e as HTMLElement).style.display = 'none'; });
  expect(violations(await measure(page)).length, 'display:none is caught by the height check').toBeGreaterThan(0);
  await expect(page.getByTestId('worker-lock').first()).toBeHidden();   // and toBeVisible() in the main test would fail on it
});
