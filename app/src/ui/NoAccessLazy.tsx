import { lazyScreen } from './lazyScreen';

// Not part of the first-load JavaScript (budget): registered with lazyScreen, so it is imported right after the first screen and opens offline too.
export const NoAccess = lazyScreen(() => import('./NoAccess').then((m) => m.NoAccess));
