import { describe, expect, it } from 'vitest';
import { fabShift } from '../../src/ui/QuickAdd';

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
