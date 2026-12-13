import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings, openWorkerView } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';

// hata-162 (the guard's note on #1232, dv-32): after dv-32 the Hindi worker's spray card had its dose line under the bottom bar at 375 px, so the dose could only be read by scrolling.
// The worker must read the dose of the spray job in the FIRST view, without scrolling: the whole dose line sits between the top of the screen and the top of the bottom bar. Layout only:
// the dose text, its format, unit and size (17 px bold, dt-10) are the other specs' business and are asserted here only as «unchanged». The first view is the one after «Κατάλαβα»: while the data notice is open
// it is, by hata-65 / dv-22, the block right under the re-entry block, and it is not moved (the dose is then below it in every language; see the PR).
test.use({ serviceWorkers: 'block' });

const LAYOUTS = [[320, 'el'], [375, 'el'], [390, 'el'], [320, 'hi'], [375, 'hi'], [390, 'hi']] as const;

async function firstView(page: Page, width: number, lng: 'el' | 'hi'): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'more'); await openWorkerView(page); await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  if (lng === 'hi') await pickWorkerLang(page, 'हिन्दी');
  await expect(page.getByTestId('worker-job').first()).toBeVisible();
  await expect(page.getByTestId('note-text')).toBeVisible();   // the notes box draws last
  await page.getByTestId('worker-data-ack').click();
  await expect(page.getByTestId('worker-data-ack')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));   // «first view»: nothing scrolled
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
}

/** Room between the bottom of the dose line and the top of the bottom bar (negative: the line is under the bar), and the dose line's top (negative: above the screen). */
const room = (page: Page) => page.evaluate(() => {
  const dose = document.querySelector('[data-testid="worker-job"] [data-testid="worker-dose"]')!.getBoundingClientRect();
  const bar = document.querySelector('[data-testid="worker-actions"]')!.getBoundingClientRect();
  return { below: Math.round(bar.top - dose.bottom), top: Math.round(dose.top), h: Math.round(dose.height), font: getComputedStyle(document.querySelector('[data-testid="worker-dose"]')!).fontSize };
});

for (const [width, lng] of LAYOUTS) {
  test(`${lng} ${width} px: the dose line of the spray job is whole inside the first view, above the bottom bar`, async ({ page }) => {
    test.setTimeout(90_000);
    await firstView(page, width, lng);
    const r = await room(page);
    expect(r.top, `dose line top ${JSON.stringify(r)}`).toBeGreaterThanOrEqual(0);
    expect(r.below, `dose line bottom must clear the bar ${JSON.stringify(r)}`).toBeGreaterThanOrEqual(0);
    // unchanged: the same text and size (the dose is never rounded, never re-sized for this)
    expect(await page.getByTestId('worker-dose').first().innerText()).toBe(lng === 'hi' ? 'मात्रा: 0,1 kg/στρ.' : 'Δόση: 0,1 kg/στρ.');
    expect(r.font).toBe('17px');
    // the safety order stays: the re-entry block is above the job, nothing of it hidden
    const rei = await page.getByTestId('worker-rei').first().boundingBox();
    const job = await page.getByTestId('worker-job').first().boundingBox();
    expect(rei!.y + rei!.height, 're-entry block above the job card').toBeLessThanOrEqual(job!.y);
    await expect(page.getByTestId('worker-rei').first()).toBeVisible();
  });
}

// escape attempt: the check above must catch a dose line that is pushed under the bar (it must not pass because it measures nothing)
test('escape attempt: extra space above the job (the room that is left, plus 20 px) puts the dose line under the bar and the measure sees it', async ({ page }) => {
  test.setTimeout(90_000);
  await firstView(page, 375, 'hi');
  const clean = (await room(page)).below;
  expect(clean, 'clean first').toBeGreaterThanOrEqual(0);
  // rk-3: the spacer is the room that is left plus 20 px (it was a fixed 60 px, which stopped being enough once the review band got smaller)
  await page.getByTestId('worker-job').first().evaluate((c, h) => { const d = document.createElement('div'); d.style.height = `${h}px`; c.before(d); }, clean + 20);
  expect((await room(page)).below, 'the spacer pushes the dose under the bar').toBeLessThan(0);
});
