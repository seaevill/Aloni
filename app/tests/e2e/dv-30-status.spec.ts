import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { closeCutList, openCutList } from './helpers/cut-list';

test.use({ viewport: { width: 375, height: 812 } });

// dv-30a: a status is shown by THREE cues, and colour is the fourth: an icon, a word and a shape (blocked = dark filled bar + lock, hold/warn/frost = 2 px solid edge, unknown = 2 px DASHED edge + «?» + its word, ready = sickle, no edge).
// Visual only: the state a chip shows is still decided by the same code (statusOf, the wait rules); these tests also pin that an unknown state is never drawn as free and a blocked one never loses its fill.
type Shape = { status: string; icon: string; word: string; edge: string; dark: boolean };
const shapes = (page: Page, scope: string): Promise<Shape[]> => page.evaluate((sel) => {
  const lum = (css: string): number => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(css); if (!m) return 1; const [r, g, b] = [m[1], m[2], m[3]].map((v) => Number(v) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
  return [...document.querySelectorAll<HTMLElement>(`${sel} [data-status]`)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => {
    const cs = getComputedStyle(e);
    return { status: e.getAttribute('data-status') ?? '', icon: e.querySelector('svg')?.getAttribute('data-icon') ?? '', word: (e.textContent ?? '').trim(), edge: `${cs.borderTopStyle} ${cs.borderTopWidth}`, dark: lum(cs.backgroundColor) < 0.08 };
  });
}, scope);
const EDGE: Record<string, string> = { hold: 'solid 2px', warn: 'solid 2px', unsigned: 'solid 2px', frost: 'solid 2px', unknown: 'dashed 2px' };

function expectThreeCues(list: Shape[], where: string): void {
  expect(list.length, `${where}: there are statuses to look at`).toBeGreaterThan(0);
  for (const s of list) {
    expect(s.icon, `${where} ${s.status}: an icon`).not.toBe('');
    expect(s.word.length, `${where} ${s.status}: a word`).toBeGreaterThan(0);
    if (EDGE[s.status]) expect(s.edge, `${where} ${s.status}: its edge`).toBe(EDGE[s.status]);
    if (s.status === 'blocked') expect(s.dark, `${where}: blocked is the dark filled bar`).toBe(true);
    else expect(s.dark, `${where} ${s.status}: only blocked is a dark fill`).toBe(false);
  }
}

test('gallery: every status has icon + word + its own shape; the four that matter in glare differ without colour', async ({ page }) => {
  await page.goto('/?ds-gallery');
  await expect(page.getByTestId('ds-gallery')).toBeVisible();
  const list = await shapes(page, '[data-testid="gallery-chips"]');
  expect(list.map((s) => s.status).sort()).toEqual(['blocked', 'frost', 'hold', 'info', 'ready', 'unknown', 'unsigned', 'warn']);
  expectThreeCues(list, 'gallery');
  const by = Object.fromEntries(list.map((s) => [s.status, s]));
  const sig = (k: string) => `${by[k]!.icon}|${by[k]!.edge}|${by[k]!.dark}`;
  expect(new Set(['blocked', 'warn', 'unknown', 'ready'].map(sig)).size, 'blocked, warn, unknown and ready differ by icon, edge or fill').toBe(4);
  expect(by.unknown!.icon).toBe('question');
  expect(by.blocked!.icon).toBe('lock');
  expect(await page.locator('.ds-chip:not([data-status])').count(), 'every chip is a status').toBe(0);
});

test('Demo: every status on Σήμερα, Φυτά and Αποθήκη has an icon and a word; an unknown wait is dashed; a held one is solid; nothing unknown is drawn free', async ({ page }) => {
  test.setTimeout(90_000);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  const rows = await (await openCutList(page)).getByTestId('cut').evaluateAll((els) => els.map((e) => ({ state: e.getAttribute('data-state') ?? '', status: e.querySelector('[data-testid=cut-line] [data-status]')?.getAttribute('data-status') ?? '', word: (e.querySelector('[data-testid=cut-line]')?.textContent ?? '').trim() })));
  expect(rows.length).toBeGreaterThan(0);
  for (const r of rows) {
    expect(r.status, `state ${r.state}`).toBe({ free: 'ready', from: 'hold', unknown: 'unknown' }[r.state]);
    if (r.state === 'unknown') expect(r.word, 'an unknown wait never wears the word of a free one').not.toBe(rows.find((x) => x.state === 'free')?.word ?? '');   // the word itself («Λείπει αναμονή») is the app's existing wording: not changed here, see «Wording for Bora» in the PR
  }
  expectThreeCues(await shapes(page, 'body'), 'Σήμερα + Λίστα κοπής');   // the whole page: the list's chips and any chip still on Σήμερα
  await closeCutList(page);
  await goTab(page, 'crops');
  await expect(page.getByTestId('crop-open').first()).toBeVisible();
  expectThreeCues(await shapes(page, 'main'), 'Φυτά');
  await goTab(page, 'stock');
  await expect(page.getByTestId('product').first()).toBeVisible();
  expectThreeCues(await shapes(page, 'main'), 'Αποθήκη');
  expect(await page.locator('main .ds-chip:not([data-status])').count()).toBe(0);
});
