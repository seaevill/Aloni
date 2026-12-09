import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';

// ev-65 (4), finding #1216: the dose line of the worker's job card is 17 px bold (dt-10), so the LONGEST dose + unit must keep the figure whole and next to its unit at the narrowest phones,
// in both worker languages, and the text on screen is exactly what formatDose + the unit key produce (never rounded, the unit never dropped). Demo only: the longest unit key we have
// (ml/100 L νερό, from the unit list) and a many-digit figure.
test.use({ serviceWorkers: 'block' });

const FIGURE = '123,4567';
for (const width of [320, 375, 390]) {
  for (const hindi of [false, true]) {
    test(`${hindi ? 'hi' : 'el'} ${width} px: the longest dose keeps the figure whole and beside its unit, nothing overflows sideways, the text is the stored dose with only the decimal comma`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await fixClock(page); await iphone(page); await openSettings(page);
      await loadDemoAndSettle(page, 'demo-season-load');
      await page.evaluate(() => new Promise<void>((ok, bad) => {
        const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
        o.onsuccess = () => {
          const tx = o.result.transaction(['jobs'], 'readwrite'); const all = tx.objectStore('jobs').getAll();
          tx.oncomplete = () => ok();
          all.onsuccess = () => { for (const j of all.result as Array<Record<string, unknown>>) if (j.kind === 'spray' && j.status === 'planned') tx.objectStore('jobs').put({ ...j, dose_str: '123.4567', dose_unit: 'ml/100l' }); };
        };
      }));
      await page.reload();
      await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByRole('button', { name: 'Νίκος' }).click();
      await expect(page.getByTestId('worker-app')).toBeVisible();
      if (hindi) await pickWorkerLang(page, 'हिन्दी');
      const doses = page.getByTestId('worker-dose');
      await expect(doses.first()).toBeVisible();
      const unit = hindi ? 'ml/100 L (νερό · पानी)' : 'ml/100 L νερό';
      const expected = `${hindi ? 'मात्रा' : 'Δόση'}: ${FIGURE} ${unit}`;
      expect(await doses.count()).toBeGreaterThan(0);
      for (let i = 0; i < await doses.count(); i++) {
        const dose = doses.nth(i);
        await dose.scrollIntoViewIfNeeded();
        expect(await dose.innerText(), 'the figure is the stored one with only the decimal comma (no rounding), the unit is whole').toBe(expected);
        // the visual line of every character: the figure and the first word of the unit («ml/100») must all sit on ONE line (a break between the figure and its unit, or inside the figure, is a misread dose)
        const lines = await dose.evaluate((el, fig) => {
          const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text; const s = node.data;
          const lineOf = (from: number, to: number): number[] => { const r = document.createRange(); r.setStart(node, from); r.setEnd(node, to); return [...new Set([...r.getClientRects()].map((q) => Math.round(q.top)))]; };
          const a = s.indexOf(fig); const unitStart = a + fig.length + 1; const wordEnd = s.indexOf(' ', unitStart) === -1 ? s.length : s.indexOf(' ', unitStart);
          return { figure: lineOf(a, a + fig.length), figureAndUnitWord: lineOf(a, wordEnd) };
        }, FIGURE);
        expect(lines.figure, 'the figure is not split over lines').toHaveLength(1);
        expect(lines.figureAndUnitWord, 'no line break between the figure and its unit').toHaveLength(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways overflow of the page').toBe(true);
      expect(await doses.first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth + 0.5 && e.scrollWidth <= Math.ceil(e.clientWidth); }), 'the dose line stays inside the screen and its own box').toBe(true);
    });
  }
}
