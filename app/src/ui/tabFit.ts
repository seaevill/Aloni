// hata-181h (2): at large text the five tab labels broke inside the word. How wide a word is depends on the phone's font, so it is measured, not guessed: the labels keep their normal size wherever they fit,
// and only where one would split or be cut they are all drawn at the largest size that fits, never under 14 px.
const FLOOR = 14;

/** True when every label is on one line inside its tab, whichever tab is the selected (bold) one. */
function fits(tabs: HTMLElement[]): boolean {
  const labels = tabs.map((b) => b.querySelector<HTMLElement>('.lbl')!);
  const whole = labels.every((_, bold) => {
    labels.forEach((l, i) => { l.style.fontWeight = i === bold ? '700' : '600'; });
    return labels.every((l, i) => {
      const range = document.createRange();
      range.selectNodeContents(l);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      const box = tabs[i].getBoundingClientRect();
      return rects.every((r) => Math.abs(r.top - rects[0].top) < 1) && rects.every((r) => r.left >= box.left - 0.5 && r.right <= box.right + 0.5);
    });
  });
  labels.forEach((l) => l.style.removeProperty('font-weight'));
  return whole;
}

function fit(nav: HTMLElement): void {
  const tabs = [...nav.querySelectorAll('button')];
  const set = (px?: number): void => tabs.forEach((b) => { if (px === undefined) b.style.removeProperty('font-size'); else b.style.fontSize = `${px}px`; });
  set();
  if (!nav.offsetWidth || fits(tabs)) return;      // a hidden bar (inside a form) has nothing to measure: it is measured when it is shown
  let low = FLOOR, high = parseFloat(getComputedStyle(tabs[0]).fontSize);
  if (high <= FLOOR) return;
  for (let step = 0; step < 8; step++) { const mid = (low + high) / 2; set(mid); if (fits(tabs)) low = mid; else high = mid; }
  set(low);
}

let stop: (() => void) | undefined;

/** Ref of the tab bar: measures again when the bar, a label or the text size («.rem-probe» is 1rem wide) changes size. */
export function fitTabs(nav: HTMLElement | null): void {
  stop?.();
  stop = undefined;
  if (!nav || typeof ResizeObserver === 'undefined') return;
  let frame = 0;
  const seen = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => fit(nav)); });
  [nav, ...nav.querySelectorAll('.lbl, .rem-probe')].forEach((el) => seen.observe(el));
  stop = () => { seen.disconnect(); cancelAnimationFrame(frame); };
}
