import { t, type I18nKey } from '../i18n';

/** The keys of `order` whose error is set, in the form's own order (hata-55: the «fill in» message names only what is really missing). */
export function missingKeys<K extends string>(errors: object, order: readonly K[]): K[] {
  const e = errors as Readonly<Record<string, unknown>>;
  return order.filter((k) => e[k] === true);
}

const FIELD = { plantings: 'form.missing.plantings', product: 'form.missing.product', worker: 'form.missing.worker', applicator: 'form.missing.applicator', plannedFor: 'form.missing.plannedFor', time: 'form.missing.time', dose: 'form.missing.dose', doseUnit: 'form.missing.doseUnit' } as const satisfies Record<string, I18nKey>;

/** «Συμπληρώστε: δόση, μονάδα δόσης.» — the fields still missing, named with the glossary words. */
export function missingMessage(keys: readonly (keyof typeof FIELD)[]): string {
  return t('form.missing', { fields: keys.map((k) => t(FIELD[k])).join(', ') });
}
