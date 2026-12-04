import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';
import { closeSheetAndSettle, settleBacks, trackBacks } from './helpers/sheet';

// [probe, do not merge] q-2n: what does the reloaded page start with after `location.hash = …; reload()`?
// An init script keeps a log in sessionStorage (it survives the reload) of: the hash at document start, every history write and every popstate.
async function log(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      const k = '__q2n'; const now = () => Math.round(performance.now());
      const add = (s: string) => { try { sessionStorage.setItem(k, (sessionStorage.getItem(k) ?? '') + `${now()} ${s}\n`); } catch { /* ignore */ } };
      add(`START hash=${location.hash} nav=${(performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? '?'}`);
      for (const f of ['replaceState', 'pushState'] as const) { const o = history[f].bind(history); history[f] = ((s: unknown, t: string, u?: string | URL | null) => { add(`${f} -> ${String(u)} (was ${location.hash}) ${(new Error().stack ?? '').split('\n').slice(1, 6).map((x) => x.trim().replace(/https?:\/\/[^/]+\/assets\//, '')).join(' < ')}`); return o(s, t, u); }) as typeof history.replaceState; }
      window.addEventListener('popstate', () => add(`popstate hash=${location.hash}`));
      window.addEventListener('hashchange', () => add(`hashchange hash=${location.hash}`));
    } catch { /* ignore */ }
  });
}

async function flowA(page: Page, browserName: string, info: { repeatEachIndex: number }, cold: boolean, tag: string): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'el'); } catch { /* ignore */ } });
  await fixClock(page);
  await trackBacks(page);
  await log(page);
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('kpi-parcels').click();
  const rows = page.getByTestId('sheet-parcels').locator('button.ds-row');
  await expect(rows.first()).toBeVisible();
  await rows.first().click();
  await expect(page.getByTestId('sheet-parcel')).toBeVisible();
  await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/\/sheet\/parcel\/[A-Za-z0-9_-]+$/);
  await settleBacks(page);
  await page.reload();
  await expect(page.getByTestId('sheet-parcel')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('sheet-parcels')).toBeVisible();
  await closeSheetAndSettle(page);
  await settleBacks(page);
  await page.evaluate(() => { try { sessionStorage.setItem('__q2n', (sessionStorage.getItem('__q2n') ?? '') + '--- typed address, about to reload ---\n'); } catch { /* ignore */ } });
  let inPage = '-'; let urlRight = '-';
  if (cold) { await page.goto('about:blank'); await page.goto('/#/demo/parcels/sheet/parcel/no-such-field'); } else {
    await page.evaluate(() => { location.hash = '#/demo/parcels/sheet/parcel/no-such-field'; });
    inPage = await page.evaluate(() => location.hash);
    urlRight = page.url();
    await page.reload();
  }
  const urlAfter = page.url();
  const shown = await page.getByTestId('sheet-notfound').isVisible().catch(() => false);
  await page.waitForTimeout(1500);
  const shown2 = await page.getByTestId('sheet-notfound').isVisible().catch(() => false);
  const hashEnd = await page.evaluate(() => location.hash);
  const trace = await page.evaluate(() => sessionStorage.getItem('__q2n'));
  const bad = !shown2;
  console.log(`${tag} browser=${browserName} repeat=${info.repeatEachIndex} ${bad ? 'FAIL' : 'ok'} inPageHash=${inPage} pageUrlRightAfterSet=${urlRight} urlAfterReload=${urlAfter} shownAtOnce=${shown} shownAfter1.5s=${shown2} hashEnd=${hashEnd}`);
  if (bad) console.log(`${tag}-TRACE repeat=${info.repeatEachIndex}\n${trace}`);
}

test('probe A: the real flow of hata-47-tappable-rows:115, typed address then reload, with logging', async ({ page, browserName }, info) => { await flowA(page, browserName, info, false, 'Q2N-A'); });
test('probe A2: the same flow, the address opened cold (about:blank, then goto)', async ({ page, browserName }, info) => { await flowA(page, browserName, info, true, 'Q2N-A2'); });

test('probe B2: bare browser, about:blank then goto the address 60 times: what does the new document start with?', async ({ page, browserName }, info) => {
  await log(page);
  let stale = 0; const started: string[] = [];
  for (let i = 0; i < 60; i += 1) {
    await page.goto('about:blank');
    await page.goto(`/#/demo/parcels/sheet/parcel/no-such-${i}`);
    const startLine = await page.evaluate(() => (sessionStorage.getItem('__q2n') ?? '').split('\n').find((l) => l.includes('START')) ?? 'none');
    if (!startLine.includes(`no-such-${i}`)) { stale += 1; started.push(`${i}:${startLine}`); }
    await page.evaluate(() => { try { sessionStorage.setItem('__q2n', ''); } catch { /* ignore */ } });
  }
  console.log(`Q2N-B2 browser=${browserName} repeat=${info.repeatEachIndex} loads=60 staleStart=${stale} ${started.slice(0, 3).join(' | ')}`);
});

test('probe B: bare browser, no app code: set the hash, reload at once, what does the new document start with?', async ({ page, browserName }, info) => {
  await log(page);
  await page.goto('/#/demo/parcels');
  let stale = 0; let started: string[] = [];
  for (let i = 0; i < 60; i += 1) {
    await page.evaluate((n) => { sessionStorage.setItem('__q2n', ''); location.hash = `#/demo/parcels/sheet/parcel/no-such-${n}`; }, i);
        await page.reload();
    const startLine = (await page.evaluate(() => (sessionStorage.getItem('__q2n') ?? '').split('\n').find((l) => l.includes('START')) ?? 'none')) ;
    if (!startLine.includes(`no-such-${i}`)) { stale += 1; started.push(`${i}:${startLine}`); }
  }
  console.log(`Q2N-B browser=${browserName} repeat=${info.repeatEachIndex} reloads=60 staleStart=${stale} ${started.slice(0, 3).join(' | ')}`);
  expect(true).toBe(true);
});
