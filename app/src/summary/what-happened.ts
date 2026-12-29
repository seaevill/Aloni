import { parseWhole } from '@aloni/rules-core';
import type { Row } from '../db/schema';
import { formatDate, lang, LANG_META, t, tn } from '../i18n';
import { skipLabelKey } from './job-facts';
import { dayOf, type DoneRecord } from './today';

// «Τι έγινε σήμερα» (VOICE.md §3, P1-P5): today told in sentences, built ONLY from today's records. A missing value is said once («δεν γράφτηκε …») and never guessed or turned into 0.
// Information only: no advice, no verdict, no dose, no waiting date. Crates are whole numbers added exactly; a number that cannot be read is counted apart and never added.
export interface Sentence { id: string; text: string }
export interface WhatHappenedInput {
  /** today's sprays and harvests, as `doneRecords` makes them (a missing destination stays `undefined`) */ records: readonly DoneRecord[];
  /** the stored name of a crop or a field ('' when there is none) */ name: (id: string) => string;
  /** jobs closed today with «Δεν έγινε» */ skipped: readonly { parcelId: string; reason: string | undefined }[];
  /** days late of every open job planned for an earlier day */ lateDays: readonly number[];
  /** the Athens day of the latest harvest written before today */ lastCutDay: string | undefined;
  /** hata-190: where the harvests went, as kept on the phone, could not be read */ destUnread?: boolean | undefined;
}

/** Greek «από την Πέμ 19 Νοε» / «από τη Δευ 30 Νοε»: τη(ν) keeps the ν before a vowel and before κ π τ ξ ψ γκ μπ ντ. The other languages take the plain date. */
export const dateWithArticle = (iso: string): string => {
  const d = formatDate(iso);
  const article = /^Σάβ/.test(d) ? 'το' : /^(?:[αεηιουωάέήίόύώ]|[κπτξψ]|γκ|μπ|ντ)/i.test(d) ? 'την' : 'τη';   // Σάββατο is neuter, the other six days are feminine
  return lang.value === 'el' ? `${article} ${d}` : d;
};
const join = (items: readonly string[]): string => new Intl.ListFormat(LANG_META[lang.value].locale, { type: 'conjunction' }).format(items);
const sum = (rs: readonly DoneRecord[]): number => rs.reduce((n, r) => { const w = parseWhole<'Crates'>(r.crates ?? ''); return w.known ? n + w.value : n; }, 0);   // only readable whole crates are added
const group = <T>(items: readonly T[], key: (x: T) => string): T[][] => { const m = new Map<string, T[]>(); for (const x of items) m.set(key(x), [...(m.get(key(x)) ?? []), x]); return [...m.values()]; };

export function whatHappened(i: WhatHappenedInput): { recorded: boolean; sentences: Sentence[] } {
  const out: Sentence[] = [];
  const say = (id: string, text: string): void => { out.push({ id, text }); };
  const nm = (id: string, unknown: string): string => (id !== '' && i.name(id) !== '' ? i.name(id) : unknown);
  const where = (key: 'ui.wh.from' | 'ui.wh.at', id: string): string => (i.name(id) !== '' ? t(key, { parcel: i.name(id) }) : key === 'ui.wh.from' ? t('ui.wh.from.unknown') : t('ui.wh.at.unknown'));
  const harvests = i.records.filter((r) => r.kind === 'harvest');
  const known = harvests.filter((r) => r.crates !== undefined);
  const total = sum(known);
  const unread = i.destUnread === true && harvests.some((r) => r.destination === undefined);   // then no store / direct count and no «not written»
  if (harvests.length === 0) {
    say('nocut', t('ui.wh.nocut'));
    if (i.lastCutDay !== undefined) say('lastcut', t('ui.wh.lastcut', { d: dateWithArticle(i.lastCutDay) }));
  }
  if (known.length > 0) {
    const items = group(known, (r) => `${r.cropId}|${r.parcelId}`).map((g) => ({ n: sum(g), crop: nm(g[0]!.cropId, t('ui.wh.crop.unknown')), from: where('ui.wh.from', g[0]!.parcelId) }));
    say('cut', items.length === 1 ? tn('ui.wh.cut1', total, { crop: items[0]!.crop, from: items[0]!.from }) : tn('ui.wh.cut', total, { list: join(items.map((x) => tn('ui.wh.item', x.n, { crop: x.crop, from: x.from }))) }));
    const store = sum(known.filter((r) => r.destination === 'store')); const dispatch = sum(known.filter((r) => r.destination === 'dispatch'));
    if (store > 0 && !unread) say('store', tn('ui.wh.store', store));
    if (dispatch > 0 && !unread) say('dispatch', tn('ui.wh.dispatch', dispatch));
  }
  if (unread) say('dest-unread', `${t('ui.done.dest')}: ${t('loads.store.unknown')}`);
  const noDest = unread ? [] : harvests.filter((r) => r.destination === undefined);
  if (noDest.length > 0) { const c = sum(noDest.filter((r) => r.crates !== undefined)); say('dest-unknown', tn('ui.wh.dest.unknown', noDest.length, { c: c > 0 ? ` (${tn('ui.wh.crates', c)})` : '' })); }
  const bad = harvests.length - known.length;
  if (bad > 0) say('bad-crates', tn('ui.wh.bad', bad));
  const who = group(known.filter((r) => r.worker !== ''), (r) => `${r.worker}|${r.cropId}|${r.parcelId}`).map((g) => tn('ui.wh.cutby.item', sum(g), { who: g[0]!.worker, crop: nm(g[0]!.cropId, t('ui.wh.crop.unknown')), at: where('ui.wh.at', g[0]!.parcelId) }));
  if (who.length > 0) say('cutby', t('ui.wh.cutby', { list: who.join(' · ') }));
  const noWorker = known.filter((r) => r.worker === '').length;
  if (noWorker > 0) say('cutby-none', tn('ui.wh.cutby.none', noWorker));
  const sprays = i.records.filter((r) => r.kind === 'spray');
  if (sprays.length > 0) say('done', tn('ui.wh.done', sprays.length, { list: sprays.map((r) => t('ui.wh.spray', { who: r.worker === '' ? t('ui.wh.who.unknown') : r.worker, at: where('ui.wh.at', r.parcelId), product: r.product })).join(' · ') }));
  i.skipped.forEach((s, n) => {
    const key = s.reason === undefined ? undefined : skipLabelKey(s.reason);
    say(`skip-${n}`, t('ui.wh.skip', { at: where('ui.wh.at', s.parcelId), note: key === undefined ? t('ui.wh.skip.noreason') : t('ui.wh.skip.reason', { reason: t(key) }) }));
  });
  if (i.lateDays.length > 0) say('late', tn('ui.wh.late', i.lateDays.length, { d: i.lateDays.length === 1 ? ` (${tn('ui.wh.days', i.lateDays[0]!)})` : '' }));
  return { recorded: i.records.length > 0 || i.skipped.length > 0, sentences: out };
}

/** The Athens day of the latest harvest written BEFORE `today` (a removed or undated one does not count); `undefined` when there is none, and the sentence is then left out. */
export function lastCutDay(harvests: readonly Row[], today: string): string | undefined {
  const days = harvests.filter((h) => !h.deleted_at).map((h) => dayOf(h.harvested_at)).filter((d) => d !== '' && d < today);
  return days.length === 0 ? undefined : days.reduce((a, b) => (a > b ? a : b));
}

/** The jobs closed today with «Δεν έγινε»: the field of the first planting they cover ('' = none written) and the reason exactly as stored (`undefined` = none written). */
export function skippedToday(jobs: readonly Row[], links: readonly Row[], plantings: readonly Row[]): { parcelId: string; reason: string | undefined }[] {
  return jobs.map((j) => {
    const p = plantings.find((x) => x.id === links.find((l) => l.job_id === j.id)?.planting_id);
    return { parcelId: typeof p?.parcel_id === 'string' ? p.parcel_id : '', reason: typeof j.skip_reason === 'string' && j.skip_reason !== '' ? j.skip_reason : undefined };
  });
}
