// hata-181h (10): the farm code was split at a hyphen on phones with almost enough room for it. How wide a code is depends on its letters and on the phone's font, so it is measured, not guessed:
// where it fits on one line (using at most 12 px of the card's right padding) it stays in one piece; everywhere else it is plain text, exactly as before, so the card never grows.
const BLEED = 12;   // the same number as .farm-code.whole in tokens.css (--sp-12)

function fit(code: HTMLElement, card: HTMLElement): void {
  code.classList.add('whole');                       // width:max-content, so the box is as wide as the code on one line (nowrap would not do: <wbr> still breaks)
  const css = getComputedStyle(card);
  const room = card.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) + BLEED;
  if (!card.clientWidth || code.offsetWidth > room) code.classList.remove('whole');
}

let stop: (() => void) | undefined;

/** Ref of the farm code's line: fits the code now, and again when the card changes size (screen width or text size) or the fonts arrive. */
export function fitCode(line: HTMLElement | null): void {
  stop?.();
  stop = undefined;
  const code = line?.querySelector<HTMLElement>('.farm-code');
  const card = line?.parentElement;
  if (!code || !card || typeof ResizeObserver === 'undefined') return;
  let frame = 0;
  const later = (): void => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => fit(code, card)); };
  const seen = new ResizeObserver(later);
  seen.observe(card);
  void document.fonts?.ready.then(later);
  stop = () => { seen.disconnect(); cancelAnimationFrame(frame); };
  fit(code, card);
}
