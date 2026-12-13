import { expect, test } from '@playwright/test';
import { iphone, LANGS } from './helpers/iphone';
import { loadDemoAndSettle } from './helpers/demo';
import { goTab } from './helpers/tabs';

// hata-35: the weather card on Σήμερα is one tap target (it opens the weather sheet). While the stored weather has not arrived (or a parcel has no location)
// it shows the «put a location» prompt, and that card was 39 px tall - under the 56 px bar of ux-bar.spec. Checked here in every language and in sun mode.
test('the no-location weather card is a full-size tap target in every language and in sun mode', async ({ page }) => {
  test.setTimeout(120_000);
  await iphone(page);
  await goTab(page, 'more');
  await page.getByTestId('open-settings').click();
  await loadDemoAndSettle(page);
  for (const lang of LANGS) {
    await goTab(page, 'today');
    await goTab(page, 'more');
    await page.getByRole('button', { name: lang, exact: true }).click();
    await goTab(page, 'today');
    await page.getByTestId('conditions').waitFor();
    for (const sun of [false, true]) {
      const h = await page.evaluate(({ sun: on, text }) => {
        if (on) document.documentElement.setAttribute('data-sun', ''); else document.documentElement.removeAttribute('data-sun');
        const strip = document.querySelector('[data-testid=weather-strip]') as HTMLElement;
        strip.innerHTML = `<button type="button" class="wx-line" data-testid="weather-open"><span class="wx-none" data-testid="wx-none">${text}</span></button>`;   // the markup WeatherStrip draws when there is no stored weather (rk-1: the prompt sits inside the one-line button)
        return { card: strip.getBoundingClientRect().height, tap: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap')) || 56 };
      }, { sun, text: lang === 'EL' ? 'Βάλτε θέση στο χωράφι. Ο καιρός θα εμφανιστεί όταν συνδεθεί ο λογαριασμός.' : lang === 'TR' ? 'Tarlaya konum ekleyin. Hesap bağlanınca hava durumu burada görünecek.' : 'Put a location on the field. The weather will appear once the account is connected.' });
      expect(h.card, `${lang} sun=${sun}`).toBeGreaterThanOrEqual(h.tap);
    }
  }
});
