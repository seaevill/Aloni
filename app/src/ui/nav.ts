import { signal } from '@preact/signals';

export type Tab = 'today' | 'crops' | 'parcels' | 'orders' | 'stock' | 'more';
/** The open tab; screens may send the farmer to another one (e.g. «add a field» from an empty screen). */
export const tab = signal<Tab>('today');

/** The worker view (Demo farm only, same phone): the id of the roster worker being shown, or undefined for the owner's own screens. */
export const workerView = signal<string | undefined>(undefined);
/** The roster id of the worker whose screen is shown (set by WorkerApp once her row is known): the only bell her address may open. */
export const workerSelf = signal<string | undefined>(undefined);

/** «Προσθήκη χωραφιού» on an empty Σήμερα opens the parcel form directly (one tap). */
export const openParcelForm = signal(false);

/** rk-1 (4a): «Κοπή» in the cut list sheet asks Σήμερα to open the harvest form with this planting; read once by Σήμερα (the form re-checks the planting when it opens). */
export const cutRequest = signal<string | undefined>(undefined);

/** A planting row on a field's page opens the page of its crop: the id of the crop row, read once by the Φυτά screen (dv-20). */
export const openCropId = signal<string | undefined>(undefined);
/** The field a crop page was opened from (set together with `openCropId`, read once by Φυτά): Back from that crop page returns to this field's page (hata-37). */
export const cropFromParcelId = signal<string | undefined>(undefined);
/** Back from such a crop page asks the Χωράφια tab to open this field's page again; read once by Χωράφια. */
export const reopenParcelId = signal<string | undefined>(undefined);

/** The line on Σήμερα about records to complete opens «Αρχείο ψεκασμών» (inside Άλλα) directly. */
export const openRegister = signal(false);

/** The backup-age row on Σήμερα opens the backup page (Άλλα → Ρυθμίσεις και σύνδεση → Αντίγραφο δεδομένων) directly. */
export const openBackup = signal(false);

// The address says where you are: #/<own|demo>/<tab>. A reload (or a cold start) comes back to the same farm and tab; the same is kept in the device-only setting `ui_state` when the address is empty.
export type FarmKey = 'own' | 'demo';
export const TABS_IN_ORDER: readonly Tab[] = ['today', 'crops', 'parcels', 'orders', 'stock', 'more'];
/** A detail sheet that is open (kind = what it explains, id = which one). It rides on the address, so a reload or a shared link comes back to the same sheet. */
export interface SheetRef { kind: string; id: string }
/** The open detail sheet, or undefined. */
export const sheet = signal<SheetRef | undefined>(undefined);
export function parseHash(hash: string): { farm: FarmKey; tab: Tab; sheet?: SheetRef } | undefined {
  const m = /^#\/(own|demo)\/(today|crops|parcels|orders|stock|more)(?:\/sheet\/([a-z][a-z-]*)\/([A-Za-z0-9_-]+))?$/.exec(hash);
  if (!m) return undefined;
  const base = { farm: m[1] as FarmKey, tab: m[2] as Tab };
  return m[3] !== undefined && m[4] !== undefined ? { ...base, sheet: { kind: m[3], id: m[4] } } : base;
}
export const hashOf = (farm: FarmKey, t: Tab, s?: SheetRef): string => (s ? `#/${farm}/${t}/sheet/${s.kind}/${s.id}` : `#/${farm}/${t}`);
// hata-44: the address names the sheet from the moment it opens to the moment it closes. It is written right here, in openSheet and closeSheet, and not only by the effect in App.tsx a render later: a reload or a PWA restart
// inside that gap used to bring back a sheet that was just closed. Only the sheet part is rewritten (the farm and the tab of the address stay as they are; the effect in App.tsx still writes those, and stays as the fallback).
// A sheet's own history entry going away (backstack.ts `leave`) lands on the entry below it, which was given the sheet's address when the sheet opened: backstack calls this again right then.
export const writeSheet = (): void => {
  const at = parseHash(location.hash);
  const next = at && hashOf(at.farm, at.tab, sheet.value);
  if (next && next !== location.hash) history.replaceState(history.state, '', next);      // only when the sheet part is wrong: a screen that is not a sheet never touches the history here
};
/** A sheet takes its history entry (backstack.ts). While it opens the address names it on the entry the farmer is on (writeSheet); the entry UNDER the sheet gets the address without it before the new top entry takes the address with it:
 *  closing the sheet goes back to a clean entry, so a reload that lands right after the close (before any event could fix the address) cannot bring the sheet back. A screen that is not a sheet pushes as before. */
export const pushEntry = (isSheet: boolean): void => {
  const at = isSheet ? parseHash(location.hash) : undefined;
  if (at?.sheet) history.replaceState(history.state, '', hashOf(at.farm, at.tab));
  history.pushState({ aloni: 1 }, '', at?.sheet ? hashOf(at.farm, at.tab, at.sheet) : location.href);
};
/** Opens a detail sheet (the address changes with it). */
export const openSheet = (kind: string, id: string): void => { sheet.value = { kind, id }; writeSheet(); };
export const closeSheet = (): void => { sheet.value = undefined; writeSheet(); };
/** hata-47: the sheet a planting sheet was opened from (a crop, a job or a field), kept with the planting it was opened for: Close and Back return THERE. A reload loses it (the planting then falls back to its crop's sheet). */
export const sheetFrom = signal<{ planting: string; from: SheetRef } | undefined>(undefined);
export const openSheetFrom = (kind: string, id: string, from: SheetRef): void => { sheetFrom.value = { planting: id, from }; openSheet(kind, id); };
/** ev-41: the sheet a product page was opened from (the wait sheet): Close and Back return THERE. A reload loses it (the product page then simply closes). */
export const productFrom = signal<{ product: string; from: SheetRef } | undefined>(undefined);
export const openProductFrom = (id: string, from: SheetRef): void => { productFrom.value = { product: id, from }; openSheet('product', id); };
export function savedState(v: unknown): { farm: FarmKey; tab: Tab } | undefined {
  const o = v as { farm?: unknown; tab?: unknown } | null | undefined;
  return o && (o.farm === 'own' || o.farm === 'demo') && TABS_IN_ORDER.includes(o.tab as Tab) ? { farm: o.farm, tab: o.tab as Tab } : undefined;
}
