import { lazyScreen } from './lazyScreen';
import { openSheet, type Tab } from './nav';
import { registerSheet, type SheetProps } from './sheets';

// Σήμερα drill-down sheets. hata-47: the sheets' code is NOT in the first-load JavaScript (the budget is full, tests/e2e/first-load-budget.spec.ts): each kind is registered here and its component is fetched
// when first needed; `warmLazyScreens()` fetches them all right after the first screen, so they open offline too (see lazyScreen.tsx).
export const openCropSheet = (cropId: unknown): void => { if (typeof cropId === 'string') openSheet('crop', cropId); };
export const SHEET_TAB: Tab = 'today';

registerSheet('crates', lazyScreen<SheetProps>(() => import('./TodaySheets').then((m) => m.CratesSheet)));
registerSheet('parcels', lazyScreen<SheetProps>(() => import('./TodaySheets').then((m) => m.ParcelsSheet)));
registerSheet('crops', lazyScreen<SheetProps>(() => import('./TodaySheets').then((m) => m.CropsSheet)));
registerSheet('cut', lazyScreen<SheetProps>(() => import('./TodaySheets').then((m) => m.CutSheet)));
registerSheet('crop', lazyScreen<SheetProps>(() => import('./TodaySheets').then((m) => m.CropSheet)));
registerSheet('planting', lazyScreen<SheetProps>(() => import('./PlantingById').then((m) => m.PlantingById)));   // hata-46 / hata-47: one planting; Close returns to the sheet that opened it
registerSheet('parcel', lazyScreen<SheetProps>(() => import('./ParcelSheet').then((m) => m.ParcelSheet)));       // hata-47: one field from the fields list
registerSheet('cutlist', lazyScreen<SheetProps>(() => import('./CutListSheet').then((m) => m.CutListSheet)));   // ar-1a: «Κοπή σήμερα» (owner only); not in the first-load JavaScript
