import { effect } from '@preact/signals';
import { sunMode } from '../ui/sunmode';

// dt-9 (83): the status bar takes the PAGE's own colour, read from the page (the token), not typed here: «Φως ημέρας» (white page) and any later theme change it with no second list of colours.
effect(() => {
  void sunMode.value;      // run again when the look changes
  queueMicrotask(() => { document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.body).backgroundColor); });
});
