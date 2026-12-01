// Probe 2e: what does the farmer see about storage durability and backups? Production build (4812), Chromium with an iPhone user agent (Safari NOT emulated: only the UA string).
import { chromium } from 'playwright';
import { mkdtempSync, readFileSync } from 'node:fs';
const S = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
for (const ua of [undefined, UA]) {
  const dir = mkdtempSync(`${S}/prof-store-`);
  const ctx = await chromium.launchPersistentContext(dir, { executablePath: '/usr/bin/google-chrome', viewport: { width: 375, height: 667 }, locale: 'el-GR', timezoneId: 'Europe/Athens', acceptDownloads: true, ...(ua ? { userAgent: ua, isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(() => localStorage.setItem('onboarding_seen', '1'));
  const page = ctx.pages()[0];
  await page.goto('http://127.0.0.1:4812/');
  await page.locator('nav.tabs button').first().waitFor();
  const p = await page.evaluate(async () => ({ persisted: await navigator.storage.persisted(), standalone: matchMedia('(display-mode: standalone)').matches }));
  console.log(`--- UA=${ua ? 'iPhone' : 'Chromium'}: ${JSON.stringify(p)}`);
  // a real record: one parcel
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('input.input').nth(0).fill('Χωράφι'); await page.locator('input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.waitForTimeout(800);
  console.log('Σήμερα backup row:', JSON.stringify(await page.getByTestId('backup-stale').innerText().catch(() => '<none>')));
  console.log('Σήμερα texts mentioning storage/home screen:', JSON.stringify((await page.locator('main').innerText()).split('\n').filter((l) => /Οθόνη Αφετηρίας|εγγυάται|αντίγραφο/.test(l))));
  // the backup page
  await page.getByTestId('backup-stale-go').click().catch(() => undefined);
  await page.waitForTimeout(800);
  const notes = await page.locator('p.draft[role=note]').allInnerTexts();
  console.log('backup page warnings:', JSON.stringify(notes));
  console.log('backup page note:', JSON.stringify(await page.getByTestId('backup-note').innerText().catch(() => '<none>')));
  // export while OFFLINE
  await ctx.setOffline(true);
  const dl = page.waitForEvent('download', { timeout: 10000 }).catch(() => undefined);
  await page.getByRole('button', { name: /Εξαγωγή/ }).first().click().catch((e) => console.log('no export button', String(e).split('\n')[0]));
  const d = await dl;
  if (d) { const f = `${S}/out/backup-probe-${ua ? 'ios' : 'chr'}.json`; await d.saveAs(f); const b = JSON.parse(readFileSync(f, 'utf8')); console.log('export offline: file', d.suggestedFilename(), 'parcels', b.tables.parcels.length, 'settings keys', b.settings.map((s) => s.key).join(',')); }
  else console.log('export offline: no download event (iOS path may use the share sheet)', JSON.stringify(await page.getByTestId('backup-msg').innerText().catch(() => '<no msg>')));
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.waitForTimeout(500);
  console.log('Σήμερα backup row after export:', JSON.stringify(await page.getByTestId('backup-stale').innerText().catch(() => '<none>')));
  await ctx.close();
}
