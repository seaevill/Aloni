import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// perf: the Demo farm's code (importer, sample rows, guide cases) is NOT in the first-load JavaScript (tests/e2e/first-load-budget.spec.ts has little room). src/db/index.ts keeps the three entry points
// (loadDemo, loadDemoSeason, deleteDemo) as thin wrappers over import('./demo-load') and registers that chunk for the post-first-screen warm-up, so «remove demo» still works offline in the first session.
// Behaviour (what the Demo contains, that it stays in the Demo farm) is covered by demo-isolation / import-demo / demo-season-load tests and tests/e2e/demo-remove-offline.spec.ts.
const src = (name: string): string => readFileSync(fileURLToPath(new URL(`../../src/${name}`, import.meta.url)), 'utf8');

describe('the Demo farm code is a lazy chunk', () => {
  it('no first-load module imports the Demo modules statically', () => {
    const index = src('db/index.ts');
    for (const m of ['import-demo', 'demo-guide', 'demo-extra', 'demo-weather', 'demo-load']) expect(index, m).not.toMatch(new RegExp(`^import\\s[^\\n]*/${m}'`, 'm'));
    expect(index).toMatch(/import\('\.\/demo-load'\)/);
    expect(index).toMatch(/warmLater\(demoCode\)/);                          // fetched after the first screen, like the lazy screens
  });
  it('the Demo modules are reached only from demo-load', () => {
    for (const m of ['import-demo', 'demo-guide']) {
      for (const f of ['db/index.ts', 'ui/MoreSettings.tsx', 'ui/App.tsx', 'main.tsx']) expect(src(f), `${f} -> ${m}`).not.toMatch(new RegExp(`from '[^']*/${m}'`));
    }
  });
  it('the public names are unchanged', async () => {
    const db = await import('../../src/db');
    expect(typeof db.loadDemo).toBe('function');
    expect(typeof db.loadDemoSeason).toBe('function');
    expect(typeof db.deleteDemo).toBe('function');
  });
});
