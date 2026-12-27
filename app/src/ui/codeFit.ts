// hata-181h (10): the farm code was split at a hyphen on phones with almost enough room for it. How wide a code is depends on its letters and on the phone's font, so it is measured, not guessed:
// where it fits on one line (using at most 12 px of the card's right padding) it stays in one piece; everywhere else it is plain text, exactly as before, so the card never grows.
const BLEED = 12;   // the same number as .farm-code.whole in tokens.css (--sp-12)

function fit(line: HTMLElement, card: HTMLElement): void {
  const code = line.querySelector<HTMLElement>('.farm-code');
  if (!code) return;
  code.classList.add('whole');                       // width:max-content, so the box is as wide as the code on one line (nowrap would not do: <wbr> still breaks)
  const css = getComputedStyle(card);
  const room = card.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) + BLEED;
  if (!card.clientWidth || code.offsetWidth > room) code.classList.remove('whole');
}

/** Layout effect of the farm code's line, run after EVERY render (a restored backup changes the code while the card is on screen). It fits the code before the screen is painted,
 *  and again when the card's width or the text size changes, or when the fonts arrive. Returns the clean-up. */
export function keepCodeWhole(line: HTMLElement | null): (() => void) | undefined {
  const card = line?.parentElement;
  if (!line || !card) return undefined;
  fit(line, card);
  if (typeof ResizeObserver === 'undefined') return undefined;
  const size = (): string => `${card.clientWidth} ${getComputedStyle(line).fontSize}`;
  let last = size(), frame = 0, live = true;
  // Measured inside the observer's call (before the paint, so no stale frame is shown). Fitting can change the card's HEIGHT: the card is taken off the observer meanwhile,
  // or the browser reports «ResizeObserver loop». Back on it, the first report has the same width and text size and does nothing.
  const seen = new ResizeObserver(() => {
    const now = size();
    if (now === last) return;
    last = now;
    seen.unobserve(card);
    fit(line, card);
    frame = requestAnimationFrame(() => seen.observe(card));
  });
  seen.observe(card);
  void document.fonts?.ready.then(() => { if (live) fit(line, card); });
  return () => { live = false; seen.disconnect(); cancelAnimationFrame(frame); };
}
