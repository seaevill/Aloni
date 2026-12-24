import { readFileSync } from 'node:fs';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import config from '../../vite.config';

// bakim-ilkyuk: the app is built (and tested) with Dexie's modern build. Same package, same version; only the bare name is redirected.
const installed = JSON.parse(readFileSync(new URL('../../../node_modules/dexie/package.json', import.meta.url), 'utf8')) as { version: string };
const alias = (config.resolve!.alias as { find: RegExp; replacement: string }[])[0];

describe('the Dexie build alias', () => {
  it('loads the installed version from dist/modern', () => {
    expect(alias.replacement.endsWith('/dexie/dist/modern/dexie.min.mjs')).toBe(true);
    expect(Dexie.semVer).toBe(installed.version);
  });
  it('redirects only the bare package name', () => {
    expect(alias.find.test('dexie')).toBe(true);
    for (const other of ['dexie/dist/dexie.js', 'dexie-cloud-addon', 'fake-dexie']) expect(alias.find.test(other)).toBe(false);
  });
});
