import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';

// PROBE (q-2g, do not merge): the same steps as hata-99-worker-pill-page-end.spec.ts, but logs a timestamped picture of the scroll geometry. No app code is touched.
async function openWorker(page: Page, width: number, lang?: RegExp) {
  await page.setViewportSize({ width, height: 667 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  if (lang) await pickWorkerLang(page, lang);
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}
const snap = (page: Page, label: string) => page.evaluate((l) => {
  const d = document.documentElement; const vv = window.visualViewport; const x = document.querySelector('[data-testid=worker-exit]'); const n = document.querySelector('[data-testid=offline-ready]');
  return `${l} t=${Math.round(performance.now())} y=${scrollY} sh=${d.scrollHeight} bh=${document.body.scrollHeight} ih=${innerHeight} max=${d.scrollHeight - innerHeight} vv=${vv ? `${Math.round(vv.height)}/${Math.round(vv.offsetTop)}/${Math.round(vv.pageTop)}/${vv.scale}` : 'none'} exitB=${x ? Math.round(x.getBoundingClientRect().bottom) : 'none'} note=${n ? Math.round(n.getBoundingClientRect().top) : 'none'} fonts=${document.fonts.status} rs=${document.readyState}`;
}, label);

for (let i = 0; i < 6; i++) {
  for (const [name, lang] of [['Greek', undefined], ['Hindi', /हिन्दी/]] as const) {
    for (const width of [320, 375]) {
      test(`q2g-probe #${i} ${name} ${width}`, async ({ page }) => {
        await openWorker(page, width, lang);
        const log: string[] = [];
        log.push(await snap(page, 'opened'));
        await page.evaluate(() => window.__aloniTest?.offlineReady());
        await expect(page.getByTestId('offline-ready')).toBeVisible();
        log.push(await snap(page, 'noteVisible'));
        const frames = await page.evaluate(() => new Promise<string[]>((done) => {
          const out: string[] = []; const t0 = performance.now(); const d = document.documentElement;
          const s = (l: string) => out.push(`${l} +${Math.round(performance.now() - t0)}ms y=${scrollY} sh=${d.scrollHeight} max=${d.scrollHeight - innerHeight}`);
          s('before'); window.scrollTo(0, 99999); s('call');
          let n = 0; const tick = () => { n++; s(`raf${n}`); if (n < 12) requestAnimationFrame(tick); else done(out); };
          requestAnimationFrame(tick);
        }));
        log.push(...frames);
        log.push(await snap(page, 'afterRaf12'));
        await page.waitForTimeout(300); log.push(await snap(page, '+300ms'));
        await page.waitForTimeout(1200); log.push(await snap(page, '+1500ms'));
        const atEnd = await page.evaluate(() => Math.round(scrollY) >= document.documentElement.scrollHeight - innerHeight - 1);
        console.log(`Q2GPROBE ${name} ${width} #${i} atEnd(final)=${atEnd}\n  ${log.join('\n  ')}`);
      });
    }
  }
}
