// hata-181h (7): a date and time box cannot wrap, so at large text in a narrow card the hour was cut off, and the spray time counts for the waiting periods. How wide the value is drawn depends on the phone,
// so it is measured: the text keeps its size wherever it fits, and only where it would be cut it is drawn at the size that fits. Only the register's correction form (its grid gives the box no extra width).

function fit(input: HTMLInputElement): void {
  const s = input.style;
  s.removeProperty('font-size');
  if (!input.offsetWidth) return;
  // styles.css caps every control at max-width:100%, so the cap is lifted for the measurement or the value never reads wider than the box
  const natural = (): number => { s.width = 'max-content'; s.maxWidth = 'none'; const w = input.offsetWidth; s.removeProperty('width'); s.removeProperty('max-width'); return w; };
  const css = getComputedStyle(input);
  const frame = parseFloat(css.paddingLeft) + parseFloat(css.paddingRight) + parseFloat(css.borderLeftWidth) + parseFloat(css.borderRightWidth);
  let px = parseFloat(css.fontSize);
  for (let step = 0, wide = natural(); step < 4 && wide > input.offsetWidth; step++, wide = natural()) {
    px *= (input.offsetWidth - frame - 1) / (wide - frame);   // one px to spare: the widths are whole numbers
    s.fontSize = `${px}px`;
  }
}

const watched = new WeakSet<Element>();

/** Ref of the correction form: fits its date boxes again when a box's label changes size (screen width or text size) or a value is typed. */
export function fitDates(form: HTMLElement | null): void {
  if (!form || !form.closest('.register-fill-item') || watched.has(form) || typeof ResizeObserver === 'undefined') return;
  const boxes = [...form.querySelectorAll<HTMLInputElement>('input[type="datetime-local"]')];
  let frame = 0;
  const all = (): void => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => boxes.forEach(fit)); };
  const seen = new ResizeObserver(all);
  boxes.forEach((b) => { seen.observe(b.parentElement!); b.addEventListener('input', all); });
  watched.add(form);
  boxes.forEach(fit);
}
