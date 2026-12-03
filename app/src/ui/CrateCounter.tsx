import { parseWhole } from '@aloni/rules-core';
import { t } from '../i18n';

export const MAX_CRATES = 9999;

/** The counter's one rule (the owner's and the worker's forms had the same): +1/+5/+10 add exactly, −1 never goes below 1 (below it the box is empty), nothing passes 9999. An empty or unreadable box counts as 0. */
export function stepCrates(crates: string, d: 1 | -1 | 5 | 10): string {
  const n = parseWhole<'Crates'>(crates);
  const cur = n.known ? n.value : 0;
  return cur + d < 1 ? '' : `${Math.min(cur + d, MAX_CRATES)}`;
}

/**
 * ev-48: ONE crate counter for the owner's and the worker's harvest forms: «− number +» and «+5 +10» under it, the same buttons, texts and test ids on both. The owner's number can also be typed (`typed`);
 * the worker's is only shown (she never types). The caption sits under the typed number (inside its 72 px row) so the owner's form is not taller than before; under the worker's big number it stays below the buttons. The rules are `stepCrates` above: nothing was changed, only put in one place.
 */
export function CrateCounter({ value, onChange, typed = false }: { value: string; onChange: (next: string) => void; typed?: boolean }) {
  const shown = parseWhole<'Crates'>(value).known ? value.trim() : '0';      // the worker's counter shows 0 until a number is chosen
  return (
    <>
      <div class="counter">
        <button data-testid="harvest-less" aria-label={t('harvest.less')} onClick={() => onChange(stepCrates(value, -1))}>{t('harvest.minus')}</button>
        {typed
          ? (
            <div class="cell">
              <input class="input" value={value} inputMode="numeric" autoComplete="off" aria-label={t('harvest.crates')} data-testid="harvest-crates" onInput={(e) => onChange((e.target as HTMLInputElement).value)} />
              <p class="caption muted">{t('harvest.counter')}</p>
            </div>
          )
          : <output data-testid="harvest-count" aria-live="polite">{shown}</output>}
        <button data-testid="harvest-more" aria-label={t('harvest.more')} onClick={() => onChange(stepCrates(value, 1))}>{t('harvest.plus')}</button>
      </div>
      <div class="seg two jumps" data-testid="harvest-jumps">
        <button class="big" data-testid="harvest-more5" onClick={() => onChange(stepCrates(value, 5))}>{t('harvest.more5')}</button>
        <button class="big" data-testid="harvest-more10" onClick={() => onChange(stepCrates(value, 10))}>{t('harvest.more10')}</button>
      </div>
      {!typed && <p class="caption muted">{t('harvest.counter')}</p>}
    </>
  );
}
