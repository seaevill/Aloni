// What a budget, a baseline, a measured value or a tolerance may be (bakim-sb3). A comparison with anything else (a deleted key, a text, NaN) is false
// or means something else, so the ratchets must report it, not compare with it.
export const isAmount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export const notAmount = (what: string, v: unknown): string => `${what}: ${typeof v === 'string' ? JSON.stringify(v) : String(v)} is not a finite number of 0 or more`;
