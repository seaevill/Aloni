import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { OWNER_SHEETS, WORKER_SHEETS, workerMayOpen } from '../../src/ui/sheets';

// hata-40: the worker's screen mounts the same SheetHost as the owner's. Every registered sheet kind must be classified, so a new owner sheet cannot reach a worker by default.
const SRC = fileURLToPath(new URL('../../src/', import.meta.url));
const registered = new Set<string>();
for (const f of readdirSync(SRC, { recursive: true }) as string[]) {
  if (!/\.tsx?$/.test(f)) continue;
  for (const m of readFileSync(join(SRC, f), 'utf8').matchAll(/registerSheet\(\s*'([a-z][a-z-]*)'/g)) registered.add(m[1] as string);
}

describe('who may open a detail sheet', () => {
  it('finds the registered kinds', () => expect(registered.size).toBeGreaterThan(20));
  it('every registered kind is classified as owner-only or worker-allowed (a new sheet fails here until someone decides)', () => {
    const classified = new Set([...OWNER_SHEETS, ...WORKER_SHEETS]);
    expect([...registered].filter((k) => !classified.has(k))).toEqual([]);
    expect([...classified].filter((k) => !registered.has(k))).toEqual([]);   // no stale names
  });
  it('no kind is in both lists', () => expect(OWNER_SHEETS.filter((k) => WORKER_SHEETS.includes(k))).toEqual([]));
  it('a worker may open only the notices; every owner kind and any unknown kind is refused', () => {
    expect(WORKER_SHEETS).toEqual(['notices']);
    for (const k of [...OWNER_SHEETS, 'nobody-registered-this']) expect(workerMayOpen(k)).toBe(false);
    expect(workerMayOpen('notices')).toBe(true);
  });
});
