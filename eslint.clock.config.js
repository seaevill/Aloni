// lp-32: a WARNING (never an error, so `npm run lint:clock` exits 0) for tests that read the real clock with no argument.
// The fixed-clock helpers are the only files allowed to. Kept apart from eslint.config.js because `npm run lint` uses --max-warnings 0.
import tseslint from 'typescript-eslint';
import dayAndWait from './eslint/day-and-wait.js';

export default [
  { ignores: ['**/node_modules/**', '**/test-results/**', 'app/tests/fixtures/**', 'app/tests/e2e/helpers/clock.ts', 'app/tests/e2e/helpers/farm-day.ts'] },
  { files: ['app/tests/**/*.{ts,tsx}'], languageOptions: { parser: tseslint.parser }, plugins: { 'aloni-day': dayAndWait }, rules: { 'aloni-day/no-bare-now': 'warn' } },
];
