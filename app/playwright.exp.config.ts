// PROBE (q-2l r2), never merged
export default { testDir: 'tests/q2l-exp', timeout: 120000, reporter: 'list', workers: 1, use: { browserName: 'webkit' as const, viewport: { width: 375, height: 667 }, hasTouch: true } };
