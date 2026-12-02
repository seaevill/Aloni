import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const script = read('../../public/boot-watchdog.js');
const html = read('../../index.html');
const headers = read('../../public/_headers');

describe('boot watchdog (the logo-for-ever incident)', () => {
  it('is a same-origin external script: the CSP allows no inline script', () => {
    expect(html).toMatch(/<script src="\/boot-watchdog\.js"[^>]*><\/script>/);
    expect(/Content-Security-Policy:[^\n]*script-src 'self'[;\n]/.test(headers)).toBe(true);
    expect(/Content-Security-Policy:[^\n]*unsafe-inline/.test(headers)).toBe(false);
    expect(html.replace(/<script [^>]*src="[^"]+"[^>]*><\/script>/g, '')).not.toMatch(/<script/);
  });
  it('is tiny (it counts in the first-load budget)', () => expect(gzipSync(script).length).toBeLessThan(700));
  it('the repair only unregisters service workers and deletes Cache Storage: it never touches a record', () => {
    const code = script.replace(/^\s*\/\/.*$/gm, '');      // the comment line may name what it avoids
    expect(code).toMatch(/unregister\(\)/); expect(code).toMatch(/caches\.delete/);
    for (const forbidden of [/indexedDB/i, /localStorage/, /sessionStorage/, /deleteDatabase/, /\.clear\(/, /\.put\(/, /(?<!caches)\.delete\(/, /fetch\(/]) expect(code).not.toMatch(forbidden);
  });
  it('speaks el, tr and en with the «Επιδιόρθωση» button, no promise of safety', () => {
    expect(script).toContain('Επιδιόρθωση'); expect(script).toContain('Uygulama açılmadı'); expect(script).toContain('The app did not start');
    expect(script).not.toMatch(/ασφαλ|güvenli|\bsafe/i);
  });
  it('the app reports its own 8 s boot timeout to it', () => expect(read('../../src/main.tsx')).toMatch(/__aloniBootFail[\s\S]*8000/));
});
