import { t } from '../i18n';
import { formatCrates, formatQty } from '../i18n/format';
import type { CropFacts } from '../orders/gap';

/** hata-67: the facts of one crop for a day, as ONE sentence: «Παραγγέλθηκαν 20 · στην αποθήκη: 46 · σήμερα κόπηκαν 0». The board row and the crop sheet both draw it from `CropFacts`, so they say the same. An unknown store is said as unknown, never as 0. */
export const factsText = (f: CropFacts): string => {
  const store = f.inStore === undefined ? t('loads.store.unknown') : formatQty(f.inStore);
  const nodest = f.unknownDestination === undefined ? '' : ` · ${t('loads.facts.nodest', { u: formatQty(f.unknownDestination) })}`;      // op-3e (B5): «στην αποθήκη: 6 · 30 χωρίς προορισμό»
  return t('loads.facts', { o: formatCrates(f.ordered), s: `${store}${nodest}`, c: formatCrates(f.cutToday) });
};
export const FactsLine = ({ facts }: { facts: CropFacts }) => <small data-testid="tomorrow-facts">{factsText(facts)}</small>;
