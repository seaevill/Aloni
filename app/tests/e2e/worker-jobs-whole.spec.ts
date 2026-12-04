import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';

// q-2g (2026-12-04): the worker screen reads nine tables on its own and drew the job cards after each read, so the page grew in steps (a probe on PR #1053 measured scrollHeight 2380 -> 2604
// px 52 ms after a scroll to the very end in WebKit CI; hata-99-worker-pill-page-end.spec.ts then saw «the page is scrolled to its very end» = false, green on the retry). A job card drawn
// before the last read is shown without its product, its field or its lock. This test does not time anything: it records every picture of the job cards (a MutationObserver sees each commit)
// and asks that the cards are never shown in a state other than their last one, the «no jobs» line included.
test.use({ viewport: { width: 375, height: 812 } });

const OBSERVER = `(() => {
  const log = []; window.__jobs = log; let last = '';
  const snap = () => {
    const cards = [...document.querySelectorAll('[data-testid="worker-job"]')];
    const state = cards.length + '/' + document.querySelectorAll('[data-testid="worker-lock"]').length + '/' + document.querySelectorAll('[data-testid="worker-nojobs"]').length + '/' + cards.map((c) => (c.textContent || '').trim()).join('|');
    if ((cards.length || document.querySelector('[data-testid="worker-nojobs"]')) && state !== last) { last = state; log.push(state); }
  };
  new MutationObserver(snap).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
})();`;

async function openWorker(page: Page): Promise<void> {
  await page.addInitScript(OBSERVER);
  await fixClock(page, '2026-12-03T10:00:00Z');
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await expect(page.getByTestId('worker-job').first()).toBeVisible();
  await page.waitForTimeout(500);   // nothing may change after the first picture; the observer lists every change that did
}

test('the worker screen draws its job cards once, with their locks (never a card without its mark or a «no jobs» line first)', async ({ page }) => {
  await openWorker(page);
  const seen = await page.evaluate(() => (window as unknown as { __jobs: string[] }).__jobs.map((s) => s.slice(0, 160)));
  expect(seen, 'every different picture of the job cards:\n' + seen.join('\n')).toHaveLength(1);
  expect(seen[0]!.split('/')[0], 'the Demo worker has jobs').not.toBe('0');
});
