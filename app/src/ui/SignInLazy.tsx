import { lazyScreen } from './lazyScreen';

// The sign-in card (and the farm set-up under it) is not part of the first-load JavaScript (hata-74: the budget had no room for the sign-out code). It is registered with lazyScreen, so it is imported right after the first screen and opens offline too.
export const SignIn = lazyScreen(() => import('./SignIn').then((m) => m.SignIn));
