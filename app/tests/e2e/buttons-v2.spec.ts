import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings, openWorkerView } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { workerView } from './helpers/worker-view';

// dv-15 (design v2): every button wears the shared look. With the full-season Demo at 375 px, on the screens of the tour: at most ONE primary button per view, every .btn is at least 48 px high,
// has a name, centres its icon with its label, is not just a colour (secondary has a line, tertiary an underline, destructive text); the harvest form has no target under 56 px.
type Probe = { primary: string[]; low: string[]; nameless: number; misaligned: string[]; flat: string[] };

async function probe(page: Page): Promise<Probe> {
  return page.evaluate(() => {
    const layer = document.querySelector('.ds-sheet-layer');
    const root: ParentNode = layer ?? document.querySelector('main') ?? document;
    const shown = (e: Element) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
    const out: Probe = { primary: [], low: [], nameless: 0, misaligned: [], flat: [] };
    for (const b of root.querySelectorAll<HTMLElement>('.btn')) {
      if (!shown(b)) continue;
      const label = `${b.getAttribute('data-testid') ?? b.className} "${(b.textContent ?? '').trim().slice(0, 24)}"`;
      const cls = b.classList;
      if (!cls.contains('secondary') && !cls.contains('quiet') && !cls.contains('danger') && !cls.contains('lime') && !cls.contains('shutter') && !b.hasAttribute('disabled') && b.getAttribute('aria-disabled') !== 'true') out.primary.push(label);
      const r = b.getBoundingClientRect();
      if (r.height < 48) out.low.push(`${label} ${Math.round(r.height)}px`);
      if (!(b.textContent ?? '').trim() && !b.getAttribute('aria-label')) out.nameless++;
      const ico = b.querySelector('.btn-ico');
      if (ico) { const i = ico.getBoundingClientRect(); if (Math.abs(i.top + i.height / 2 - (r.top + r.height / 2)) > 2) out.misaligned.push(label); }
      const cs = getComputedStyle(b);
      if (cls.contains('quiet') && cs.textDecorationLine !== 'underline') out.flat.push(`${label}: tertiary without underline`);
      if (cls.contains('secondary') && (cs.borderTopStyle !== 'solid' || parseFloat(cs.borderTopWidth) < 1)) out.flat.push(`${label}: secondary without its line`);   // a 1.5 px line is drawn as 1 px on a 1x screen, so the test asks for a line, not for the half pixel
    }
    return out;
  });
}

const leave = async (page: Page) => { await page.getByRole('button', { name: /Πίσω|Επιστροφή|Back|Geri/ }).first().click(); };
const closeSheet = async (page: Page) => { await page.getByTestId('sheet-close').first().click(); };

test('buttons: one primary per view, 48 px minimum, named, icons centred, never colour alone (full-season Demo, 375 px)', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  const bad: string[] = []; const visited: string[] = [];
  const at = async (name: string) => {
    visited.push(name);
    const p = await probe(page);
    if (p.primary.length > 1) bad.push(`${name}: ${p.primary.length} primary buttons: ${p.primary.join(' | ')}`);
    bad.push(...p.low.map((x) => `${name}: too low ${x}`), ...p.misaligned.map((x) => `${name}: icon off-centre ${x}`), ...p.flat.map((x) => `${name}: ${x}`));
    if (p.nameless) bad.push(`${name}: ${p.nameless} button(s) without a name`);
  };
  await goTab(page, 'today'); await at('today');
  await page.getByTestId('spray-open').click(); await at('spray-form'); await leave(page);
  await page.getByTestId('quick-open').click(); await at('quick-add');
  await page.getByTestId('quick-observe').click(); await at('observe-form'); await leave(page);
  await goTab(page, 'crops'); await at('crops'); await page.getByTestId('crop-open').first().click(); await at('crop-detail'); await leave(page);
  await goTab(page, 'parcels'); await at('parcels'); await page.getByTestId('parcel-open').first().click(); await at('parcel-detail'); await leave(page);
  await goTab(page, 'stock'); await at('stock'); await page.getByTestId('product-source-open').first().click(); await at('product-sheet'); await closeSheet(page);
  await goTab(page, 'more'); await at('more');
  await page.getByTestId('open-settings').click(); await at('settings'); await leave(page);
  await openWorkerView(page); await expect(page.getByTestId('worker-app')).toBeVisible();
  for (const tab of ['jobs', 'harvest', 'observe'] as const) { await workerView(page, tab); await at(`worker-${tab}`); }
  expect(visited.length).toBe(15);
  expect(bad).toEqual([]);
});

test('the harvest form: every target is at least 56 px, one primary button', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'today');
  await page.getByTestId('harvest-open').click();
  await expect(page.getByTestId('harvest-crates')).toBeVisible();
  await page.waitForTimeout(400);
  const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main button, main a, main input, main select, main textarea')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && e.getAttribute('type') !== 'hidden' && r.height < 56; }).map((e) => `${e.tagName} ${e.getAttribute('data-testid') ?? e.className} ${Math.round(e.getBoundingClientRect().height)}px`));
  expect(small).toEqual([]);
  expect((await probe(page)).primary.length).toBeLessThanOrEqual(1);
});

test('escape attempt: the probe catches a second primary button, a 40 px button and a nameless one', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await page.evaluate(() => {
    const main = document.querySelector('main')!;
    for (const [id, css] of [['p1', ''], ['p2', ''], ['low', 'min-height:0;height:40px']] as const) { const b = document.createElement('button'); b.className = 'btn'; b.dataset.testid = id; b.textContent = id; if (css) b.setAttribute('style', css); main.append(b); }
    const n = document.createElement('button'); n.className = 'btn secondary'; main.append(n);
  });
  const p = await probe(page);
  expect(p.primary.length).toBeGreaterThanOrEqual(3);
  expect(p.low.some((x) => x.includes('low'))).toBe(true);
  expect(p.nameless).toBeGreaterThanOrEqual(1);
});

// dv-15b: richer buttons. Secondary = soft brand-tinted fill (never plain white), a 1 px line, a very faint shadow, dark-green label and a leading icon where the action has one.
// Primary = deep green with a gentle top-to-bottom gradient and a soft shadow. Sun mode keeps the flat black-on-white version.
test('richer buttons: tinted secondary with icon, deep-green gradient primary, flat in Sun mode', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'today');
  const look = (id: string) => page.getByTestId(id).first().evaluate((b) => { const cs = getComputedStyle(b); const ico = b.querySelector('.btn-ico svg'); return { cls: b.className, bg: cs.backgroundColor, image: cs.backgroundImage, shadow: cs.boxShadow, border: cs.borderTopWidth, color: cs.color, icon: !!ico, rank: b.classList.contains('secondary') }; });
  const spray = await look('spray-open'); const harvest = await look('harvest-open');
  expect(harvest.cls).toBe('cut-record');                        // rk-1 (4b-7): the harvest button is the cut card's outlined «Καταγραφή», as drawn (no icon, no tint)
  for (const b of [spray]) {
    expect(b.icon, 'a leading icon').toBe(true);
    expect(b.bg).not.toBe('rgb(255, 255, 255)');                 // tinted, not plain white
    expect(b.bg).toBe('rgb(227, 239, 222)');                      // --c-brand-tint
    expect(b.shadow).not.toBe('none');                            // a very faint shadow
    expect(parseFloat(b.border)).toBeGreaterThanOrEqual(1);
  }
  await page.getByTestId('harvest-open').click();
  const save = await look('harvest-save');
  expect(save.rank).toBe(false);
  expect(save.image).toContain('linear-gradient');                // gentle top-to-bottom gradient
  expect(save.shadow).not.toBe('none');
  expect(save.bg).toBe('rgb(18, 61, 41)');                        // deep green --btn-deep
  await page.getByTestId('harvest-cancel').click();
  await page.evaluate(() => document.documentElement.setAttribute('data-sun', ''));
  const sun = await look('spray-open');
  expect(sun.bg).toBe('rgb(255, 255, 255)');                      // Sun mode: flat, high contrast
  expect(sun.shadow).toBe('none');
  expect(sun.color).toBe('rgb(0, 0, 0)');
});
