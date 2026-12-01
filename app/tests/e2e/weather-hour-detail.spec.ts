import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 } });

// ar-21 step a: tapping an hour of the Demo weather sheet opens that hour's measurements (never a verdict, never a made-up value).
async function openSheet(page: Page) {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.getByTestId('weather-strip').click();
  return page.getByTestId('sheet-weather');
}

test('an hour is a button; Enter opens its detail with temperature, wind + direction, gusts, humidity, rain chance and mm', async ({ page }) => {
  const sheet = await openSheet(page);
  const hour = sheet.getByTestId('weather-hour').nth(3);                  // 15:00
  await expect(hour).toHaveJSProperty('tagName', 'BUTTON');
  await expect(hour).toHaveAttribute('aria-expanded', 'false');
  await hour.focus();
  await page.keyboard.press('Enter');
  await expect(hour).toHaveAttribute('aria-expanded', 'true');
  const detail = sheet.getByTestId('weather-hour-detail');
  await expect(detail).toHaveCount(1);
  await expect(detail).toBeVisible();
  for (const id of ['temp', 'wind', 'dir', 'gust', 'rh', 'pop', 'mm']) await expect(detail.getByTestId(`hd-${id}`)).toBeVisible();
  await expect(detail.getByTestId('hd-wind')).toContainText('22');
  await expect(detail.getByTestId('hd-wind')).toContainText('km/h');
  await expect(detail.getByTestId('hd-dir')).toContainText('180°');
  await expect(detail.getByTestId('hd-gust')).toContainText('34');
  await expect(detail.getByTestId('hd-rh')).toContainText('48%');
  await expect(detail.getByTestId('hd-pop')).toContainText('30%');
  await expect(detail.getByTestId('hd-mm')).toContainText('0,2');
  await expect(detail.getByTestId('hd-temp')).toContainText('°C');
  await expect(hour).toHaveAttribute('aria-controls', (await detail.getAttribute('id'))!);
});

test('a value the hourly data does not have is written «—», never 0 and never invented', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByTestId('weather-hour').nth(5).click();                  // 21:00: no gusts, rain chance or mm in the demo data
  const detail = sheet.getByTestId('weather-hour-detail');
  for (const id of ['gust', 'pop', 'mm']) {
    await expect(detail.getByTestId(`hd-${id}`)).toContainText('—');
    await expect(detail.getByTestId(`hd-${id}`)).not.toContainText(/\d/);
  }
  await expect(detail.getByTestId('hd-wind')).toContainText('9');
});

test('one hour open at a time; tapping it again closes it and the focus stays on the tapped hour', async ({ page }) => {
  const sheet = await openSheet(page);
  const rows = sheet.getByTestId('weather-hour');
  await rows.nth(1).click();
  await rows.nth(2).click();
  await expect(sheet.getByTestId('weather-hour-detail')).toHaveCount(1);
  await expect(rows.nth(1)).toHaveAttribute('aria-expanded', 'false');
  await rows.nth(2).click();
  await expect(sheet.getByTestId('weather-hour-detail')).toHaveCount(0);
  await expect(rows.nth(2)).toBeFocused();
});

test('the detail shows measurements only: no «suitable for spraying» verdict and no disease talk', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByTestId('weather-hour').nth(2).click();
  const text = (await sheet.getByTestId('weather-hour-detail').innerText()).toLowerCase();
  for (const bad of ['ψεκασμ', 'κατάλληλ', 'ασφαλ', 'ασθένει', 'ilaçlama', 'uygun', 'spray', 'suitable', 'safe', 'disease']) expect(text).not.toContain(bad);
});

test('Escape closes the whole sheet, as before', async ({ page }) => {
  const sheet = await openSheet(page);
  await sheet.getByTestId('weather-hour').first().click();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
});
