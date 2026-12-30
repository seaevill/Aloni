import { expect, test } from '@playwright/test';
import { boxAtRest } from './helpers/settle';

// q-3l: what `boxAtRest` may and may not hide, on a page of its own (no app): a slide like the detail sheet's, above a button of exactly 56 px and above one that is really short.
const SLIDE = (height: string) => `<style>@keyframes up { from { transform:translateY(100%); } to { transform:translateY(0); } } #s { position:fixed; inset:auto 0 0 0; height:600px; animation:up 1.5s cubic-bezier(.2,.7,.3,1) 1 both; }
  button { display:block; box-sizing:border-box; border:0; margin:0; padding:0; width:200px; height:${height}; }</style><div id="s"><button>x</button></div>`;

test('it measures only after the slide above the element has ended, and reads exactly 56 for a 56 px target', async ({ page }) => {
  await page.setContent(SLIDE('56px'));
  const box = await boxAtRest(page.locator('button'));
  expect(await page.evaluate(() => document.getAnimations().map((a) => a.playState))).toEqual(['finished']);
  expect(box.height).toBe(56);
  expect(box.y).toBe(667 - 600);
});

test('escape attempt: a target that is really short of 56 px, by less than the old 0.1 px allowance, still reads short', async ({ page }) => {
  await page.setContent(SLIDE('55.9375px'));
  expect((await boxAtRest(page.locator('button'))).height).toBeLessThan(56);
});

// q-3m: the other motion a measured target can be in: it was just pressed and is scaled back by a transition (ds/motion.css). The transition here is long so that the measurement certainly starts inside it.
const RELEASED = `<style>button { display:block; box-sizing:border-box; border:0; margin:0; padding:0; width:200px; height:56px; transform:scale(.98); transition:transform 1.5s linear; } button.up { transform:none; }</style><button>x</button>`;

test('a just-pressed button being scaled back reads short at once, and exactly 56 at rest', async ({ page }) => {
  await page.setContent(RELEASED);
  const button = page.locator('button');
  await button.evaluate((el) => { el.getBoundingClientRect(); el.classList.add('up'); });
  expect((await button.boundingBox())!.height).toBeLessThan(56);
  expect((await boxAtRest(button)).height).toBe(56);
});
