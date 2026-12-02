import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// perf: the crate-label sheet (and the QR encoder it brings) is NOT in the first-load JavaScript (tests/e2e/first-load-budget.spec.ts has almost no room). It is registered as a lazy screen, so it
// is fetched after the first screen (warmLazyScreens) and opens offline like the other lazy sheets. The behaviour (what the sheet shows) is covered by tests/e2e/crate-label.spec.ts.
const src = (name: string): string => readFileSync(fileURLToPath(new URL(`../../src/ui/${name}`, import.meta.url)), 'utf8');

describe('the crate-label sheet is a lazy chunk', () => {
  it('no first-load module imports it statically (only through import())', () => {
    const today = src('TodayDone.tsx');
    expect(today).not.toMatch(/^import\s[^\n]*CrateLabelSheet/m);       // `import './CrateLabelSheet'` or a named import would pull it into the entry
    expect(today).toMatch(/lazyScreen<SheetProps>\(\(\) => import\('\.\/CrateLabelSheet'\)/);
    expect(today).toMatch(/registerSheet\('crate', lazyScreen/);        // the kind stays registered (sheet-audience.test.ts classifies it as owner-only)
  });
  it('the sheet module exports the component the lazy loader returns and no longer registers itself', async () => {
    expect(src('CrateLabelSheet.tsx')).not.toMatch(/registerSheet\(/);
    expect(typeof (await import('../../src/ui/CrateLabelSheet')).CrateLabelSheet).toBe('function');
  });
});
