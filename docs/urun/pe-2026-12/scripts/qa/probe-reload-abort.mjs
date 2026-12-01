// Why does page.reload() abort right after the first parcel save (live-golive prepare(), Chromium)? Log every navigation and hash change.
import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block', locale: 'el-GR' });
await ctx.addInitScript(() => {
  localStorage.setItem('onboarding_seen', '1');
  const log = (k, v) => console.log(`NAV ${k} ${v} t=${Math.round(performance.now())}`);
  const ph = history.pushState.bind(history); history.pushState = (s, t, u) => { log('pushState', u); return ph(s, t, u); };
  const rh = history.replaceState.bind(history); history.replaceState = (s, t, u) => { log('replaceState', u); return rh(s, t, u); };
  addEventListener('hashchange', () => log('hashchange', location.hash));
});
const page = await ctx.newPage();
page.on('console', (m) => { if (m.text().startsWith('NAV')) console.log(m.text()); });
page.on('framenavigated', (f) => { if (f === page.mainFrame()) console.log('framenavigated', f.url()); });
const base = process.argv[2] ?? 'http://localhost:4174';
await page.goto(base + '/');
await page.locator('nav.tabs [data-tab="parcels"]').click();
await page.getByTestId('empty-state').locator('button').click();
await page.locator('input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('input.input').nth(1).fill('0,5');
await page.getByTestId('parcel-save').click();
console.log('--- saved, reloading', await page.evaluate(() => location.href));
try { await page.reload(); console.log('reload ok'); } catch (e) { console.log('reload FAILED:', String(e).split('\n')[0]); }
await page.waitForTimeout(1500);
console.log('url now', page.url());
await b.close();
