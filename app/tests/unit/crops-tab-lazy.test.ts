import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// hata-108: the Crops tab screen is a lazy chunk (the first load had ≈1.5 kB left of its budget). If any first-load module imports it statically again, the chunk folds back into the entry and the budget margin goes.
// The behaviour is covered by tests/e2e/hata-108-crops-lazy.spec.ts (offline in the first session, under the service worker, retry on a failed fetch).
const dir = fileURLToPath(new URL('../../src/', import.meta.url));
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : /\.tsx?$/.test(e.name) ? [`${d}${e.name}`] : []));

describe('the Crops tab screen is a lazy chunk', () => {
  it('App.tsx registers it as a lazy screen (warmed after the first screen) and imports nothing from ./Crops statically', () => {
    const app = readFileSync(`${dir}ui/App.tsx`, 'utf8');
    expect(app).not.toMatch(/^import\s[^\n]*from '\.\/Crops'/m);
    expect(app).toMatch(/const Crops = lazyScreen\(\(\) => import\('\.\/Crops'\)/);
  });
  it('no other module imports ./Crops statically (a second static importer would pull it back into the entry)', () => {
    const offenders = walk(dir).filter((f) => /^import\s[^\n]*from '(\.\/|\.\.\/ui\/)Crops'/m.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
  it('the module still exports the screen the loader returns', async () => {
    expect(typeof (await import('../../src/ui/Crops')).Crops).toBe('function');
  });
});
