import { useState } from 'preact/hooks';
import { db, realFarmId } from '../db';
import { storePhoto } from '../media/photo';
import { logRefused } from './useSubmit';

/**
 * hata-143d: the report/receipt photo picker. `storePhoto` does not throw for a refused write, it returns `{ result: 'error' }`, and the old code read `.id` of that and silently dropped the photo. Now an error (or a throw) keeps the
 * photo already chosen, sets `failed` (the form draws `<SaveFailed>`), and the next pick tries again. A saved or already-stored photo sets the id exactly as before.
 */
export function usePhotoPick(): { photoId: string | undefined; failed: boolean; pick: (e: Event) => Promise<void>; reset: () => void } {
  const [photoId, setPhotoId] = useState<string | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const pick = async (e: Event): Promise<void> => {
    const el = e.target as HTMLInputElement;
    const f = el.files?.[0];
    el.value = '';
    if (!f) return;
    setFailed(false);
    try {
      const r = await storePhoto(db, realFarmId.value, f, new Date().toISOString());
      if (r.id !== undefined) setPhotoId(r.id); else setFailed(true);
    } catch (err) { setFailed(true); logRefused(err); }
  };
  return { photoId, failed, pick, reset: () => setFailed(false) };
}
