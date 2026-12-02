import { lazyScreen } from './lazyScreen';
import type { ConflictTyped as Component } from './ConflictTyped';

// What the person typed after a conflict: a lazy chunk, kept out of the first-load JavaScript (the budget is nearly full); `warmLazyScreens()` fetches it after the first screen, so it opens offline too.
export const ConflictTyped = lazyScreen<Parameters<typeof Component>[0]>(() => import('./ConflictTyped').then((m) => m.ConflictTyped));
