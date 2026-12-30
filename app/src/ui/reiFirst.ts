import { useEffect, useState } from 'preact/hooks';

// hata-185 (safety rule 2): the drawn order (cut card, then the re-entry card) leaves the re-entry card below the first screen at large text or on a short screen.
// Then it goes above «Κοπή σήμερα». Measured on the season Demo: the card ends 550 px down at 320 px wide and 100 % text, and the tab bar takes 57 px.
const SHORT_PX = 620;

export function useReiFirst(): boolean {
  const [short, setShort] = useState(() => window.innerHeight < SHORT_PX);
  useEffect(() => {
    let width = window.innerWidth;
    // only a new WIDTH (rotation) is looked at: the browser's toolbar and the keyboard change the height alone, and the card must not jump under the finger
    const turned = (): void => { if (window.innerWidth !== width) { width = window.innerWidth; setShort(window.innerHeight < SHORT_PX); } };
    window.addEventListener('resize', turned);
    return () => window.removeEventListener('resize', turned);
  }, []);
  return short || parseFloat(getComputedStyle(document.documentElement).fontSize) > 16;
}
