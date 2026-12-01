// Does the offline chip cover the screen title or content? Production build, Demo farm, offline, scroll top and scrolled.
import { chromium } from 'playwright';
const S = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, locale: 'el-GR', timezoneId: 'Europe/Athens' });
await ctx.addInitScript(() => localStorage.setItem('onboarding_seen', '1'));
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4812/');
await page.getByTestId('empty-state').locator('button').nth(1).click();
await page.getByTestId('today-counts').waitFor();
await page.evaluate(() => navigator.serviceWorker.ready);
await ctx.setOffline(true);
await page.waitForTimeout(800);
for (const y of [0, 300]) {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const chip = document.querySelector('[data-testid="sync-chip"]')?.getBoundingClientRect();
    const h1 = document.querySelector('h1')?.getBoundingClientRect();
    const under = chip ? [...document.querySelectorAll('main h1, main h2, main p, main button, main small')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.height && q.bottom > chip.top && q.top < chip.bottom && q.right > chip.left && q.left < chip.right; }).map((e) => (e.textContent || '').trim().slice(0, 30)) : [];
    return { chip: chip && [Math.round(chip.left), Math.round(chip.top), Math.round(chip.right), Math.round(chip.bottom)], h1: h1 && [Math.round(h1.left), Math.round(h1.top), Math.round(h1.right), Math.round(h1.bottom)], under };
  });
  console.log(`scrollY=${y}:`, JSON.stringify(r));
  await page.screenshot({ path: `${S}/out/chip-overlap-${y}.png` });
}
await b.close();
