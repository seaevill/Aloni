import type { ComponentChildren } from 'preact';
import { Icon, type IconName } from '../icons/Icon';

/** The eight statuses of the sprint (§1.5). The icon, the word and the fill all differ between tones: colour is never the only signal. The words come from the caller (rules-core statusOf decides the tone; the chip only shows it). */
export const TONES = ['hold', 'blocked', 'warn', 'unsigned', 'frost', 'ready', 'unknown', 'info'] as const;
export type Tone = (typeof TONES)[number];
export const TONE_ICON: Record<Tone, IconName> = { hold: 'hourglass', blocked: 'lock', warn: 'clock', unsigned: 'pen-off', frost: 'snowflake', ready: 'sickle', unknown: 'question', info: 'info' };

/** dv-30: a status has THREE cues, colour is the fourth: an icon, a word (both always drawn) and a shape (blocked = dark filled bar, hold/warn/frost = 2 px solid edge, unknown = 2 px dashed edge, ready = no edge; ds.css). `kind` only picks how it looks: the state itself is decided by the caller's rules and is never read back from here. */
export function Status({ kind, children }: { kind: Tone; children: ComponentChildren }) {
  return <span class="ds-chip" data-tone={kind} data-status={kind}><Icon name={TONE_ICON[kind]} size="var(--icon-sm)" /><span>{children}</span></span>;
}

/** The older name of Status (same markup, same states). */
export function Chip({ tone, children }: { tone: Tone; children: ComponentChildren }) {
  return <Status kind={tone}>{children}</Status>;
}
