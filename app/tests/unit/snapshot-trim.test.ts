import { describe, expect, it } from 'vitest';
import { SNAPSHOT_MAX_LINES, trimSnapshot } from '../e2e/helpers/snapshot-trim';

// A fictional page snapshot shaped like the q-3b failure: a long page behind an open dialog, a long notes list, and the part that matters (text box value, add button, error) BELOW the list.
function fakeSnapshot(listItems: number): string {
  const page = Array.from({ length: 140 }, (_, i) => `    - paragraph [ref=e${i}]: fictional page line ${i}`);
  const notes = Array.from({ length: listItems }, (_, i) => `        - listitem [ref=n${i}]: fictional note ${i}`);
  return [
    '- main:', ...page,
    '- dialog "Fictional sheet" [active]:', '    - heading "Notes"', ...notes,
    '    - textbox "note-text": typed fictional text', '    - button "note-add"', '    - alert "note-error": SaveFailed',
  ].join('\n');
}

describe('trimSnapshot', () => {
  const long = fakeSnapshot(60);
  const lines = long.split('\n');

  it('fixture: the dialog tail sits beyond line 130 (where the old cap cut)', () => {
    expect(lines.findIndex((l) => l.includes('note-text'))).toBeGreaterThan(130);
    expect(lines.length).toBeLessThan(300);
  });

  it('keeps the part below the notes list: text box value, add button, error', () => {
    const out = trimSnapshot(long);
    expect(out).toContain('textbox "note-text": typed fictional text');
    expect(out).toContain('button "note-add"');
    expect(out).toContain('alert "note-error": SaveFailed');
    expect(out).not.toContain('more snapshot lines cut');
  });

  it('a short snapshot is returned unchanged', () => {
    expect(trimSnapshot('- main:\n  - heading "Hi"')).toBe('- main:\n  - heading "Hi"');
  });

  it('still caps a huge snapshot and says how much was cut', () => {
    const huge = fakeSnapshot(1000);
    const out = trimSnapshot(huge).split('\n');
    expect(out).toHaveLength(SNAPSHOT_MAX_LINES + 1);
    expect(out[out.length - 1]).toMatch(/^\.\.\. \(\d+ more snapshot lines cut, \d+ in total\)$/);
    expect(out[0]).toBe('- main:');
  });
});
