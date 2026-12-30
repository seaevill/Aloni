import { expect, test, type Locator, type Page } from '@playwright/test';
import { Server, mockFor, ownerInvitesWorker } from './helpers/mock-server';
import { boxAtRest } from './helpers/settle';

// ev-64 (6/6), #1201's note: «the invite block's layout inside the Card is not measured (it is invisible in the `app` project)». It only shows with a real farm, a live sign-in and the
// controller's details, so the `live` project measures it: the roster card of one worker with an open invitation (the withdraw button), the e-mail field, «send» and the QR button.
// This is a GUARD: main is already right (nothing here was red first); the mutation proof is in the PR text. The bar is the project's own (styles.css --tap = 56 px, one primary per view).
const TAP = 56;
const EDGE = 0.5;   // sub-pixel slack for the card's 1.5 px border / rounding; WebKit lays the same boxes out at fractional positions, so the slack is half a pixel, never a pixel

type Box = { x: number; y: number; width: number; height: number };
const box = async (l: Locator): Promise<Box> => (await l.boundingBox())!;

async function measure(page: Page, width: number) {
  await page.setViewportSize({ width, height: 812 });
  const card = page.locator('[data-testid="worker"]').filter({ hasText: 'Γιώργος' });
  await expect(card.getByTestId('invite-open')).toBeVisible();   // the open invitation is listed, so its withdraw button is in the block too
  const c = await box(card);
  const parts = { email: card.locator('input[type=email]'), send: card.getByTestId('invite-send'), qr: card.getByTestId('invite-qr-open'), withdraw: card.getByTestId('invite-withdraw') };
  const out: Record<string, { box: Box; inside: boolean }> = {};
  for (const [k, l] of Object.entries(parts)) {
    await l.scrollIntoViewIfNeeded();
    await expect(l).toBeVisible();
    const b = await boxAtRest(l);   // q-3m: «send» was pressed a moment ago and is scaled back by a transition
    out[k] = { box: b, inside: b.x >= c.x - EDGE && b.x + b.width <= c.x + c.width + EDGE && b.y >= c.y - EDGE && b.y + b.height <= c.y + c.height + EDGE };
  }
  const primaries = await page.getByTestId('workers').locator('button.btn:visible').evaluateAll((bs) => bs.filter((b) => !/secondary|quiet|danger/.test(b.className) && !b.hasAttribute('disabled')).map((b) => b.getAttribute('data-testid')));
  const primariesInCards = await card.locator('button.btn:visible').evaluateAll((bs) => bs.filter((b) => !/secondary|quiet|danger/.test(b.className)).length);
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const cardBox = { x: c.x, width: c.width };
  return { out, primaries, primariesInCards, scrollWidth, cardBox };
}

for (const width of [375, 320]) {
  test(`Εργάτες invite block at ${width} px: inside its Card, every target ≥ ${TAP} px, no primary button in it, no sideways scroll`, async ({ page }) => {
    const srv = new Server();
    await mockFor(page, srv, 'owner', 'bora@example.org');
    // the shared mock lists no open invitations; this one lists what was posted (the POST body carries worker_id), so the «withdraw» button is in the block
    await page.route('**/mock/rest/v1/invitations?*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(srv.invitations.map((i, n) => ({ id: `inv-${n}`, email: i.email, worker_id: (i as { worker_id?: string }).worker_id }))) }));
    await ownerInvitesWorker(page, srv);
    const m = await measure(page, width);
    for (const [k, v] of Object.entries(m.out)) {
      expect(v.inside, `${k} sits inside the worker's Card (${JSON.stringify(v.box)} vs card ${JSON.stringify(m.cardBox)})`).toBe(true);
      expect(v.box.height, `${k} is at least ${TAP} px high`).toBeGreaterThanOrEqual(TAP);
      expect(v.box.width, `${k} is at least ${TAP} px wide`).toBeGreaterThanOrEqual(TAP);
    }
    expect(m.primariesInCards, 'the invite block has no primary button: «send», the QR and «withdraw» are all secondary').toBe(0);
    expect(m.primaries.length, `visible primary buttons on the screen: ${m.primaries.join(',')}`).toBeLessThanOrEqual(1);
    expect(m.scrollWidth, 'no sideways scroll').toBeLessThanOrEqual(width);
    expect(m.cardBox.x + m.cardBox.width, 'the Card itself is inside the screen').toBeLessThanOrEqual(width);
    expect(m.cardBox.x).toBeGreaterThanOrEqual(0);
  });
}
