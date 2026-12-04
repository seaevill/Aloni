import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// q-2r: the code step puts the sign-in card's code field in view, the page scrolls to it and the screen's small app-bar title (.ds-appbar-small) fades in over 200 ms. axe sampled in that window reads the dark text at
// opacity ~0.6 or less as a colour-contrast failure (CI WebKit, 2 of 2 attempts on #1093 e03aaa1; locally the title was at opacity 0.61 the moment the code step showed; at rest the ratio is 14.99 normal / 18.77 sun).
// The app turns that transition off under prefers-reduced-motion, so this spec runs as a phone with reduced motion: the title is either hidden or fully shown, never half. The same axe rule runs on the same page; nothing is excluded.
test.use({ reducedMotion: 'reduce' });

test('live-build email and code steps meet the axe gate at 375 px', async ({ page }) => {
  await page.route('**/mock/auth/v1/otp', (route) => route.fulfill({ json: {} }));
  await page.goto('/');
  await openSettings(page);
  const signIn = page.getByTestId('sign-in');
  await expect(signIn).toBeVisible();

  const check = async (step: string) => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations.filter(({ impact }) => impact === 'serious' || impact === 'critical');
    expect(serious.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })), step).toEqual([]);
  };

  await check('email');
  await signIn.locator('input').first().fill('worker@example.org');
  await page.getByTestId('signin-send').click();
  await expect(page.getByTestId('signin-verify')).toBeVisible();
  await check('code');
});
