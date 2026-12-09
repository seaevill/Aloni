import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';

// dv-32 (design v2, S13b+): the worker's own job card opens with the crop drawing and a big «Ψεκασμός · Μαϊντανός · Λάκκα» line, the product name second (as the open-jobs board does, ev-26); the language
// button is a globe and the language's OWN name; the observation kinds carry an icon; nothing on the worker screens is below 16 px (Hindi 18 px). Looks only: the dose line is untouched (dt-10, ev-65).
test.use({ serviceWorkers: 'block' });

async function worker(page: Page, hindi: boolean): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  if (hindi) await pickWorkerLang(page, 'हिन्दी');
  await expect(page.getByTestId('worker-job').first()).toBeVisible();
  await expect(page.getByTestId('note-text')).toBeVisible();   // the notes box draws last
}

/** Every text the worker can read (an element with its own text, an input, a select) and its computed size; hidden and 1 px screen-reader-only text is not text. The Hindi dose line stays 17 px bold: dt-10 pins it and its test must stay green. */
const smallText = (page: Page, min: number, except: string[]) => page.getByTestId('worker-app').evaluate((app, [limit, skip]) => {
  const own = (el: Element) => Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '');
  return Array.from(app.querySelectorAll('*')).filter((el) => (own(el) || /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) && !(el as HTMLElement).hidden && !(skip as string[]).some((id) => el.closest(`[data-testid="${id}"]`))).map((el) => {
    const r = el.getBoundingClientRect(); const c = getComputedStyle(el);
    return { id: (el as HTMLElement).dataset.testid ?? `${el.tagName.toLowerCase()}.${el.className}`, px: parseFloat(c.fontSize), shown: r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none', text: (el.textContent ?? '').trim().slice(0, 30) };
  }).filter((s) => s.shown && s.px < (limit as number));
}, [min, except] as [number, string[]]);

for (const [lng, hindi, min] of [['el', false, 16], ['hi', true, 18]] as const) {
  test(`${lng}: nothing on the worker home, the harvest form or the observation form is smaller than ${min} px${hindi ? ' (the dose line is pinned at 17 px bold by dt-10)' : ''}`, async ({ page }) => {
    test.setTimeout(90_000);
    await worker(page, hindi);
    const skip = hindi ? ['worker-dose'] : [];
    expect(await smallText(page, min, skip), 'home').toEqual([]);
    for (const id of ['harvest', 'observe']) {
      await page.getByTestId(`worker-tab-${id}`).click();
      await expect(page.getByTestId('worker-form-back')).toBeVisible();
      expect(await smallText(page, min, skip), id).toEqual([]);
      await page.getByTestId('worker-form-back').click();
      await expect(page.getByTestId('worker-job').first()).toBeVisible();
    }
  });

  // ev-65 (6): the scan above must really catch a small text. The probe size is fixed (15 px for el, 17 px for hi: one px under the floor), the scan limit is the one the test above uses, so a loosened limit turns this red.
  const probePx = hindi ? 17 : 15;
  test(`${lng}: escape attempt: a ${probePx} px text put on the worker screen is caught by the ${min} px scan${hindi ? ' (and the dose line stays the only 17 px exception)' : ''}`, async ({ page }) => {
    test.setTimeout(90_000);
    await worker(page, hindi);
    const skip = hindi ? ['worker-dose'] : [];
    expect(await smallText(page, min, skip), 'clean before the probe').toEqual([]);
    await page.getByTestId('worker-app').evaluate((app, size) => {
      const probe = document.createElement('span'); probe.dataset.testid = 'probe-small'; probe.textContent = 'probe'; probe.style.fontSize = `${size}px`; app.append(probe);
    }, probePx);
    const found = await smallText(page, min, skip);
    expect(found.map((s) => s.id), 'the scan sees the probe').toEqual(['probe-small']);
    expect(found[0]!.px).toBe(probePx);
    if (hindi) {
      await page.getByTestId('worker-dose').first().evaluate((dose) => { const p = document.createElement('span'); p.textContent = 'dose probe'; p.style.fontSize = '17px'; dose.append(p); });
      expect((await smallText(page, min, skip)).map((s) => s.id), 'a 17 px text inside the dose line is the pinned exception, nothing else is').toEqual(['probe-small']);
    }
  });

  test(`${lng}: the own job card starts with the crop drawing and the big what-line; the product name is second; the dose line and the re-entry block are still there`, async ({ page }) => {
    await worker(page, hindi);
    const card = page.getByTestId('worker-job').first();
    const pic = card.locator('svg[data-crop]').first();
    await expect(pic, 'a drawing of the crop').toBeVisible();
    const what = card.getByTestId('worker-job-what');
    const line = (await what.innerText()).split(' · ');
    expect(line[0], 'the job kind first').toBe(hindi ? 'छिड़काव' : 'Ψεκασμός');
    expect(line.length, 'job · crop · field').toBeGreaterThanOrEqual(3);
    expect(await what.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), 'big').toBeGreaterThanOrEqual(20);
    const top = (l: ReturnType<Page['locator']>) => l.evaluate((e) => Math.round(e.getBoundingClientRect().top));
    const title = card.locator('.job-title');
    expect(await top(pic), 'the drawing is not under the product name').toBeLessThanOrEqual(await top(title));
    expect(await top(what), 'the what-line comes before the product name').toBeLessThan(await top(title));
    expect(await top(title), 'the product name before the dose').toBeLessThan(await top(card.getByTestId('worker-dose')));
    const doc = await card.evaluate((c) => [c.querySelector('[data-testid="worker-what-pic"]')!.compareDocumentPosition(c.querySelector('.job-title')!) & Node.DOCUMENT_POSITION_FOLLOWING, c.querySelector('[data-testid="worker-job-what"]')!.compareDocumentPosition(c.querySelector('.job-title')!) & Node.DOCUMENT_POSITION_FOLLOWING]);
    expect(doc.every(Boolean), 'document order too (a screen reader reads the what-line first)').toBe(true);
    expect(await card.getByTestId('worker-dose').innerText(), 'the dose text is the label\'s, as typed').toBe(hindi ? 'मात्रा: 0,1 kg/στρ.' : 'Δόση: 0,1 kg/στρ.');
    await expect(page.getByTestId('worker-rei').first()).toBeVisible();
  });
}

test('the language button is a globe and the language\'s own name, not a code; the four languages are listed by their own names', async ({ page }) => {
  await worker(page, false);
  const toggle = page.getByTestId('worker-lang-toggle');
  await expect(toggle).toHaveText('Ελληνικά');
  await expect(toggle.locator('svg[data-icon="globe"]')).toBeVisible();
  await toggle.click();
  const names = await page.getByTestId('worker-lang').locator('.seg button').allInnerTexts();
  expect(names.map((n) => n.trim())).toEqual(['Ελληνικά', 'Türkçe', 'English', 'हिन्दी']);
  await page.getByTestId('worker-lang').getByRole('button', { name: 'हिन्दी' }).click();
  await expect(toggle).toHaveText('हिन्दी');
});

test('every observation kind carries an icon (dew, frost, pest, disease) and its label is unchanged', async ({ page }) => {
  await worker(page, false);
  await page.getByTestId('worker-tab-observe').click();
  const want: Record<string, [string, string]> = { dew: ['drop', 'Δροσιά ή υγρασία'], frost_damage: ['snowflake', 'Ζημιά από παγετό'], pest: ['bug', 'Εχθρός'], disease: ['blight', 'Ασθένεια'] };
  for (const [kind, [icon, label]] of Object.entries(want)) {
    const b = page.getByTestId(`kind-${kind}`);
    await expect(b.locator(`svg[data-icon="${icon}"]`), kind).toBeVisible();
    expect((await b.innerText()).trim(), kind).toBe(label);
  }
  await expect(page.getByTestId('kind-other')).toHaveText('Άλλο');
});
