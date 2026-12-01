import type { ComponentType } from 'preact';

// The registry of detail sheets. «Every number and every card opens a sheet that says where it comes from» (docs/plan/bora-feedback-2026-11-21.md §1). A screen registers ONE component per kind
// (`registerSheet('crop', CropSheet)`); the host (App) renders the one whose kind is in the address. The component receives the id and a `close`; it renders a <DetailSheet>.
export interface SheetProps { id: string; close: () => void }
const registry = new Map<string, ComponentType<SheetProps>>();
export function registerSheet(kind: string, component: ComponentType<SheetProps>): void { registry.set(kind, component); }
export const sheetComponent = (kind: string): ComponentType<SheetProps> | undefined => registry.get(kind);

/** Who may open a kind of sheet. The worker's screen (WorkerApp) mounts the same host as the owner's, so an address typed on a worker phone must not open an owner sheet:
 *  a kind is shown to a worker ONLY if it is listed here (deny by default). Everything else is owner-only. tests/unit/sheet-audience.test.ts fails when a registered kind is in neither list. */
export const WORKER_SHEETS: readonly string[] = ['notices'];   // the worker's own bell (Bell on WorkerApp): notices about her own jobs; no dose, no stock, no prices
export const OWNER_SHEETS: readonly string[] = [
  'account', 'agsheet', 'crate', 'crates', 'crop', 'crops', 'cut', 'done', 'install', 'invite', 'job', 'jobs', 'loads', 'parcels', 'product', 'refused', 'spray', 'spraycalc', 'store', 'tomorrow', 'wait', 'weather', 'whatsnew', 'worker',
];
export const workerMayOpen = (kind: string): boolean => WORKER_SHEETS.includes(kind);
