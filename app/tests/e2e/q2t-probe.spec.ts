import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { REFUSE_WRITE, refuseWrite } from './helpers/refuse-write';
import { openCustomers } from './helpers/tabs';

// PROBE (q-2t), do not merge. Same first steps as write-refused-owner-records.spec.ts:113 up to the customer-add tap, with a page log.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

async function install(page: Page): Promise<void> {
  await page.evaluate(() => {
    const L: string[] = ((window as unknown as { __q: string[] }).__q = []);
    const t0 = performance.now();
    const now = (): number => Math.round(performance.now() - t0);
    const id = (e: EventTarget | null): string => { const el = e as HTMLElement | null; return el?.closest?.('[data-testid]')?.getAttribute('data-testid') ?? el?.tagName ?? '?'; };
    for (const ty of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click']) document.addEventListener(ty, (e) => L.push(`${now()} ${ty} -> ${id(e.target)} y=${Math.round((e as MouseEvent).clientY)} sy=${Math.round(scrollY)}`), true);
    window.addEventListener('popstate', () => L.push(`${now()} popstate`));
    document.addEventListener('focusin', (e) => L.push(`${now()} focusin ${id(e.target)}`), true);
    new MutationObserver((ms) => { for (const m of ms) for (const n of [...m.addedNodes, ...m.removedNodes]) { const el = n as HTMLElement; const tid = el.getAttribute?.('data-testid'); if (tid === 'customers' || tid === 'orders-tab' || tid === 'customer-add' || tid === 'open-customers') L.push(`${now()} ${m.addedNodes.length && [...m.addedNodes].includes(n) ? 'ADD' : 'DEL'} ${tid}`); } }).observe(document.body, { childList: true, subtree: true });
    let last = '';
    const tick = (): void => {
      const el = document.querySelector('[data-testid="open-customers"]');
      const s = `row=${el ? Math.round(el.getBoundingClientRect().top + scrollY) : 'none'} h=${document.documentElement.scrollHeight} sy=${Math.round(scrollY)}`;
      if (s !== last) { L.push(`${now()} ${s}`); last = s; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

test('customer orders: first steps', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await install(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  const ok = await page.getByTestId('customer-add').waitFor({ timeout: 6000 }).then(() => true, () => false);
  if (!ok) {
    const tops = await page.evaluate(() => [...document.querySelectorAll('[data-testid]')].slice(0, 12).map((e) => e.getAttribute('data-testid')).join(','));
    console.log('Q2T LOST\n' + (await page.evaluate(() => (window as unknown as { __q: string[] }).__q)).join('\n') + '\nTESTIDS ' + tops);
  } else {
    const log = await page.evaluate(() => (window as unknown as { __q: string[] }).__q);
    const down = log.filter((l) => l.includes(' pointerdown ')).pop(); const dt = down ? Number(down.split(' ')[0]) : -1;
    const moves = log.filter((l) => / row=/.test(l) && Number(l.split(' ')[0]) <= dt + 200);
    console.log(`Q2T ok pointerdown=${dt}ms row-changes<=down+200: ${moves.length} last=${moves[moves.length - 1] ?? 'none'} | ${down ?? ''}`);
  }
  expect(ok).toBe(true);
});
