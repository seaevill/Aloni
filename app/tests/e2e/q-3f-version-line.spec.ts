import { expect, test } from '@playwright/test';
import { goTab } from './helpers/tabs';

// q-3f: the version line under Άλλα («Αλώνι · έκδοση 10 Δεκεμβρίου 2026 · 9aded44») holds the build DATE and the build id. Both change with every merge that touches the app, and the line sat on the edge of the
// phone's width: with some dates and ids it needed a second line (+23 px), so screen-heights.spec went red on #1245 (a comment-only change that moved the date from 9 to 10 December) and would on any app change.
// The line must be ONE line for every date and every id, in every language, so the screen height does not depend on the build. Each variant below is written into the real element (the date's text node and the
// id's own element) and measured; nothing is skipped, loosened or retried.
const IDS = ['0000000', '8888888', 'dddddd0', '9aded44', 'a0a0a0a', 'fffffff'];
const LOCALES: Record<string, string> = { el: 'el-GR', tr: 'tr-TR', en: 'en-GB', hi: 'hi-IN' };

test('the version line under Άλλα stays one line, and the page the same height, for every date and build id in every language', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await goTab(page, 'more');
  await expect(page.getByTestId('build-id')).toBeVisible();
  const langs = await page.locator('.seg.two button').count();
  expect(langs, 'one button per language').toBe(Object.keys(LOCALES).length);
  const seen: string[] = [];
  for (let i = 0; i < langs; i++) {
    await page.locator('.seg.two button').nth(i).click();
    const lang = await page.evaluate(() => document.documentElement.lang);
    expect(LOCALES[lang], `unknown language ${lang}`).toBeTruthy();
    const rows = await page.evaluate(({ ids, locale }) => {
      const idEl = document.querySelector<HTMLElement>('[data-testid="build-id"]')!;
      const p = idEl.parentElement!;
      const lead = p.firstChild as Text;
      // NBSP is written as \u00a0 (not typed) so it cannot be lost in an edit: the app's date has U+00A0 between day, month and year, and the variants below must too
      // the text before the date: the real line minus a trailing «<day> <month> <year> · » (a date-less build has none)
      const base = lead.data.replace(/\d+\u00a0\S+\u00a0\d{4} · $/, '');
      const out: { key: string; lines: number; p: number; page: number; text: string }[] = [];
      for (let m = 0; m < 12; m++) {
        const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Athens' }).format(new Date(Date.UTC(2026, m, m === 1 ? 28 : 30, 12))).replace(/ /g, '\u00a0');
        for (const id of ids) {
          lead.data = `${base}${date} · `; idEl.textContent = id;
          const r = document.createRange(); r.selectNodeContents(p);
          out.push({ key: `${date} · ${id}`, lines: new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size, p: Math.round(p.getBoundingClientRect().height), page: document.documentElement.scrollHeight, text: p.textContent! });
        }
      }
      return out;
    }, { ids: IDS, locale: LOCALES[lang]! });
    expect(rows.length).toBe(12 * IDS.length);
    const multi = rows.filter((r) => r.lines !== 1).map((r) => `${r.lines} lines: ${r.text}`);
    expect(multi, `${lang}: variants that need more than one line`).toEqual([]);
    expect(new Set(rows.map((r) => r.p)).size, `${lang}: the line's height must not depend on the build`).toBe(1);
    expect(new Set(rows.map((r) => r.page)).size, `${lang}: the page's height must not depend on the build`).toBe(1);
    seen.push(lang);
  }
  expect(seen).toEqual(Object.keys(LOCALES));
});
