import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { inviteLink } from '../../src/auth/invite-link';

// 2026-12-02 incident: with "single-page-application", a hashed asset that is no longer deployed answered 200 + index.html. A service worker that installed across a deploy
// then cached HTML under /assets/index-*.js and every launch died with «MIME type text/html». The app never needs the fallback for a real path (start_url "/", hash routes,
// invite links "/?lang=", offline navigation is Workbox's navigateFallback inside the service worker), so a miss must be a real 404.
const cfg = JSON.parse(readFileSync(new URL('../../../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '')) as { assets?: { not_found_handling?: string } };
const vite = readFileSync(new URL('../../vite.config.ts', import.meta.url), 'utf8');

describe('wrangler assets: a missing file must not turn into index.html', () => {
  it('has no single-page-application fallback (a missing /assets/* file is a 404, not an HTML 200)', () => {
    expect(cfg.assets?.not_found_handling ?? 'none').not.toBe('single-page-application');
  });
  it('the app does not need the fallback: start_url and scope are "/", offline navigation is the service worker\'s own fallback', () => {
    expect(vite).toMatch(/start_url: '\/'/);
    expect(vite).toMatch(/scope: '\/'/);
    expect(vite).toMatch(/navigateFallback: '\/index\.html'/);
  });
  it('generated links are the root path with a query only (served by the real index.html)', () => {
    expect(new URL(inviteLink('https://app.example', 'el')).pathname).toBe('/');
  });
});
