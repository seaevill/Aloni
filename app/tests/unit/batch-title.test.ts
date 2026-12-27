import { describe, expect, it } from 'vitest';
import el from '../../src/i18n/el.json';
import en from '../../src/i18n/en.json';
import tr from '../../src/i18n/tr.json';

// hata-182: the lot screen draws the words of «stock.batch» and puts the code after them, so that the code can be kept whole.
describe('stock.batch', () => {
  it.each([['el', el], ['tr', tr], ['en', en]] as const)('%s ends with the code', (_lang, words) => {
    expect((words as Record<string, string>)['stock.batch']).toMatch(/^[^{}]* \{batch\}$/);
  });
});
