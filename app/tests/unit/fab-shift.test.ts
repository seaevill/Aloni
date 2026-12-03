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
});
