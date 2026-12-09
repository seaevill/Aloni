import { describe, expect, it } from 'vitest';
import { fabFallback, fabShift } from '../../src/ui/QuickAdd';

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
const fab = box(300, 520, 356, 576);

describe('fabShift (hata-2): the «＋» hops clear of the page buttons', () => {
  it('stays put when nothing is under it', () => {
    expect(fabShift(fab, [box(16, 600, 359, 672)], 610)).toBeUndefined();
    expect(fabShift(fab, [box(16, 100, 170, 170)], 610)).toBeUndefined();
  });
  it('hops above a button that is just coming up under it', () => {
    const d = fabShift(fab, [box(190, 560, 359, 632)], 610)!;
    expect(d).toBeLessThan(0);
    expect(fab.bottom + d).toBeLessThanOrEqual(560);
  });
  it('hops below a button that is mostly past, when there is room above the tab bar', () => {
    const d = fabShift(fab, [box(190, 400, 359, 530)], 700)!;
    expect(d).toBeGreaterThan(0);
    expect(fab.top + d).toBeGreaterThanOrEqual(530);
    expect(fab.bottom + d).toBeLessThanOrEqual(700 - 8);
  });
  it('never ends under the tab bar or off the top of the screen (escape attempt)', () => {
    for (let top = -80; top < 700; top += 7) {
      const d = fabShift(fab, [box(190, top, 359, top + 72)], 610);
      if (d === undefined) continue;
      expect(fab.bottom + d).toBeLessThanOrEqual(610 - 8);
      expect(fab.top + d).toBeGreaterThanOrEqual(8);
      expect(top + 72 + 0 <= fab.top + d || top >= fab.bottom + d).toBe(true);   // and it meets the button no more
    }
  });
  it('a button on the left half does not move it', () => {
    expect(fabShift(fab, [box(16, 500, 170, 600)], 610)).toBeUndefined();
  });
});

describe('fabFallback (hata-103): with no free spot the «＋» stays, over the page, clear of safety text', () => {
  const wall = box(0, 0, 375, 610);
  it('with nothing to keep clear of it stays where CSS puts it', () => {
    expect(fabShift(fab, [wall], 610)).toBeUndefined();
    expect(fabFallback(fab, [wall], [], 610)).toBe(0);
  });
  it('moves off a line of safety text that sits on its place, and stays on screen above the tab bar', () => {
    const keep = box(290, 510, 366, 586);
    const d = fabFallback(fab, [wall], [keep], 610);
    expect(d).toBeDefined(); expect(d).not.toBe(0);
    expect(fab.top + d! >= 8 && fab.bottom + d! <= 610 - 8).toBe(true);
    expect(fab.top + d! >= keep.bottom || fab.bottom + d! <= keep.top).toBe(true);
  });
  it('never leaves the screen whatever the safety text does (escape attempt)', () => {
    for (let top = -80; top < 700; top += 7) {
      const d = fabFallback(fab, [wall], [box(0, top, 375, top + 90)], 610);
      expect(d).toBeDefined();
      expect(fab.top + d!).toBeGreaterThanOrEqual(8);
      expect(fab.bottom + d!).toBeLessThanOrEqual(610 - 8);
    }
  });
  it('fits a gap exactly as tall as the plus (chips stacked down the whole column, as at 320 px): flush, covering none of them', () => {
    const chips = [20, 108, 196, 284, 372, 460, 548].map((top) => box(64, top, 330, top + 32));   // 88 px apart, 56 px between them
    const d = fabFallback(fab, [wall], chips, 610)!;
    const covers = chips.filter((c) => c.left < fab.right && fab.left < c.right && c.top < fab.bottom + d && fab.top + d < c.bottom);
    expect(covers).toEqual([]);
  });
  it('prefers a spot with the usual margin over a flush one when both cover nothing', () => {
    const d = fabFallback(fab, [wall], [box(290, 300, 366, 340)], 610)!;
    const top = fab.top + d; const bottom = fab.bottom + d;
    expect(top >= 340 + 8 || bottom <= 300 - 8 || d === 0).toBe(true);
  });
  it('with no clear spot it covers a soft box (a cut chip) before any other marked box, even when that covers more of the plus', () => {
    const held = box(16, 20, 366, 30);                                          // a thin marked line at the top of the column: the cheapest thing to cover by area
    const chips = [70, 126, 182, 238, 294, 350, 406, 462, 518].map((top) => ({ ...box(64, top, 366, top + 50), soft: true }));   // chips 50 tall, 6 apart: no gap anywhere
    const d = fabFallback(fab, [wall], [held, ...chips], 610)!;
    expect(fab.left < held.right && held.left < fab.right && held.top < fab.bottom + d && fab.top + d < held.bottom).toBe(false);
  });
  it('hata-158: when every spot is inside a marked box it takes one that covers none of what is DRAWN (a text line, a badge), not just the least of the empty box', () => {
    const wholeColumn = box(16, 8, 366, 602);                                    // a marked row as tall as the screen: every spot is inside its box
    const lines = [box(300, 520, 350, 540), box(300, 300, 350, 320)];            // but it only DRAWS two lines in the plus column
    expect(fabFallback(fab, [wall], [wholeColumn], 610, [])).toBe(0);            // without the drawn boxes the nearest spot (where it is) wins
    const d = fabFallback(fab, [wall], [wholeColumn], 610, lines)!;
    expect(lines.filter((l) => l.left < fab.right && fab.left < l.right && l.top < fab.bottom + d && fab.top + d < l.bottom)).toEqual([]);
  });
  it('hata-158: the normal hop keeps clear of drawn marks that are passed as boxes', () => {
    const d = fabShift(fab, [box(300, 520, 350, 540)], 610)!;
    expect(fab.top + d >= 540 + 8 || fab.bottom + d <= 520 - 8).toBe(true);
  });
});
