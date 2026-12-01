import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';

// PROBE – revert. hata-36: why does the max-applications box read '' right after fill('3') in WebKit CI? Logs «PROBE {...}» lines per iteration.
async function addProduct(page: Page) {
  await goTab(page, 'stock');
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('input.input').nth(0).fill('Kocide 2000');
  await page.getByRole('button', { name: 'Μυκητοκτόνο' }).click();
  await page.getByRole('button', { name: 'Κιλά (kg)' }).click();
  await page.getByTestId('product-save').click();
  await expect(page.getByTestId('toast')).toContainText('αποθηκεύτηκε');
}
const inputs = (page: Page) => page.locator('main input.input');

for (let i = 0; i < 60; i += 1) {
  test(`PROBE labeluse edit fill ${i}`, async ({ page, browserName }) => {
    await iphone(page);
    await addProduct(page);
    await page.getByTestId('labeluse-open').click();
    await page.getByTestId('labeluse-add').click();
    await page.getByRole('button', { name: 'Σπανάκι' }).click();
    await page.getByRole('button', { name: 'Μία δόση' }).click();
    await page.getByRole('button', { name: 'ml/στρ.', exact: true }).click();
    await inputs(page).nth(0).fill('0,025');
    await inputs(page).nth(1).fill('7');
    await inputs(page).nth(2).fill('24');
    await page.getByTestId('labeluse-save').click();
    const card = page.getByTestId('labeluse');
    await expect(card.getByTestId('labeluse-status')).toContainText('ΑΠΟΚΛΕΙΣΜΕΝΟ');
    await card.getByRole('button', { name: 'Επεξεργασία' }).click();
    await expect(inputs(page).nth(0)).toHaveValue('0,025');
    await expect(inputs(page).nth(3)).toHaveValue('');
    // tag the node and record every input/change/focus event with its value, and every childList change of <main>
    await page.evaluate(() => {
      const el = document.querySelectorAll('main input.input')[3] as HTMLInputElement;
      el.setAttribute('data-probe', '1');
      const w = window as unknown as { __p: string[] };
      w.__p = [];
      const at = () => Math.round(performance.now());
      for (const type of ['beforeinput', 'input', 'change', 'focus', 'blur']) el.addEventListener(type, (e) => w.__p.push(`${at()} ${type} v=${(e.target as HTMLInputElement).value}`), true);
      new MutationObserver((m) => w.__p.push(`${at()} mutation x${m.length} connected=${el.isConnected}`)).observe(document.querySelector('main')!, { childList: true, subtree: true });
      const real = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
      Object.defineProperty(el, 'value', { configurable: true, get() { return real.get!.call(this); }, set(v: string) { w.__p.push(`${at()} setValue ${JSON.stringify(v)} (was ${JSON.stringify(real.get!.call(this))})`); real.set!.call(this, v); } });
    });
    if (i % 2 === 1) await page.evaluate(() => { setInterval(() => { const t0 = performance.now(); while (performance.now() - t0 < 22) { /* main-thread jank, like a slow runner */ } }, 25); });
    await inputs(page).nth(3).fill('3');
    const snap = (label: string) => page.evaluate((l) => {
      const el = document.querySelector('[data-probe]') as HTMLInputElement | null;
      const cur = document.querySelectorAll('main input.input')[3] as HTMLInputElement | undefined;
      return { l, tagged: !!el, taggedValue: el?.value, connected: el?.isConnected, sameAsNth3: el === cur, nth3Value: cur?.value, active: document.activeElement?.tagName + (document.activeElement === el ? '(tagged)' : ''), inputs: document.querySelectorAll('main input.input').length };
    }, label);
    const s0 = await snap('0ms');
    await page.waitForTimeout(50); const s1 = await snap('50ms');
    await page.waitForTimeout(450); const s2 = await snap('500ms');
    const events = await page.evaluate(() => (window as unknown as { __p: string[] }).__p);
    const bad = s0.nth3Value !== '3' || s1.nth3Value !== '3' || s2.nth3Value !== '3';
    console.log(`PROBE ${bad ? 'BAD' : 'ok'} ${browserName} #${i} jank=${i % 2 === 1} ${JSON.stringify([s0, s1, s2])} events=${JSON.stringify(events)}`);
    expect(true).toBe(true);
  });
}
