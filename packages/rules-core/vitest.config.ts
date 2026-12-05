import { defineConfig } from 'vitest/config';

// Coverage gate for the safety-rules engine (ev-18). Run by `npm test`, so the CI
// `check` job enforces it. Local only: no report is uploaded and nothing is committed.
//
// RATCHET: these thresholds only go UP. Measured 2026-12-05 on ae6fda2 (all rounded
// down to a whole percent): statements 96.50, branches 92.93, functions 98.82,
// lines 99.15. Lowering one needs Bora's approval and a DECISIONS row; raise them
// whenever a PR lifts the measured value.
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text-summary'],
      reportsDirectory: './coverage',
      thresholds: { statements: 96, branches: 92, functions: 98, lines: 99 },
    },
  },
});
