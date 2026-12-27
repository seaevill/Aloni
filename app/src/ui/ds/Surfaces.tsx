import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Icon, type IconName } from '../icons/Icon';
import { AppBar } from './AppBar';

// Surfaces (design sprint §1.1–1.2, D3; design system v2, dv-12). Two elevations only: the page and the white Card. Rows inside a card are FLAT (56 px minimum height). Cards never nest.

/** The card: a 1 px line border, 16 px corners, no shadow, 16 px padding. Never put a Card or a List inside a Card (e2e looks for `.ds-card .ds-card`). */
export function Card({ children, testid }: { children: ComponentChildren; testid?: string }) {
  return <div class="ds-card" data-testid={testid}>{children}</div>;
}

/** The ONLY forest surface below the header, at most one per screen: white text, an optional lime pill (a label, never a status). */
export function HeroCard({ pill, heading, children }: { pill?: string; heading: string; children?: ComponentChildren }) {
  return (
    <section class="ds-hero" data-testid="ds-hero">
      {pill !== undefined && <span class="ds-hero-pill">{pill}</span>}
      <h2 class="ds-hero-title">{heading}</h2>
      {children}
    </section>
  );
}

/** A grouped list: a card with no padding that holds Rows (never another card). Its rows are divided by an inset hairline, and the last row has no line under it. */
export function List({ children, testid }: { children: ComponentChildren; testid?: string }) {
  return <div class="ds-list" data-testid={testid}>{children}</div>;
}

/** A row of a List (dv-12): leading slot · title and subtitle · trailing slot (a value, a Chip) · a chevron when it goes somewhere. 56 px at least (72 px on the worker screens), the whole row is one target. */
export function Row({ leading, heading, meta, trailing, onClick, testid }: { leading?: ComponentChildren; heading: string; meta?: string; trailing?: ComponentChildren; onClick?: () => void; testid?: string }) {
  const body = (
    <>
      {leading !== undefined && <span class="ds-lrow-lead">{leading}</span>}
      <span class="ds-lrow-text"><span class="ds-lrow-title">{heading}</span>{meta !== undefined && <span class="ds-lrow-meta">{meta}</span>}</span>
      {trailing !== undefined && <span class="ds-lrow-trailing">{trailing}</span>}
      {onClick !== undefined && <span class="ds-lrow-chevron" aria-hidden="true"><Icon name="chevron" /></span>}
    </>
  );
  const lead = leading !== undefined ? 'yes' : 'no';
  return onClick === undefined
    ? <div class="ds-lrow" data-lead={lead} data-testid={testid}>{body}</div>
    : <button type="button" class="ds-lrow" data-lead={lead} data-testid={testid} onClick={onClick}>{body}</button>;
}

/** A flat row (older screens, inside a Card): icon slot · title · meta · trailing (a Chip, a number or the chevron). A row that goes somewhere is a button and says so with the chevron. */
export function ListRow({ icon, heading, meta, trailing, onClick, testid }: { icon?: ComponentChildren; heading: string; meta?: string; trailing?: ComponentChildren; onClick?: () => void; testid?: string }) {
  const body = (
    <>
      {icon !== undefined && <span class="ds-row-icon">{icon}</span>}
      <span class="ds-row-text"><span class="ds-row-title">{heading}</span>{meta !== undefined && <span class="ds-row-meta">{meta}</span>}</span>
      {trailing !== undefined && <span class="ds-row-trailing">{trailing}</span>}
      {onClick !== undefined && <span class="ds-row-chevron"><Icon name="chevron" /></span>}
    </>
  );
  return onClick === undefined
    ? <div class="ds-row" data-testid={testid}>{body}</div>
    : <button type="button" class="ds-row" data-testid={testid} onClick={onClick}>{body}</button>;
}

/** A 56 px lime-soft tile with one icon (menus, empty rows). Decorative: the word is always beside it. */
export function IconTile({ name }: { name: IconName }) {
  return <span class="ds-tile"><Icon name={name} /></span>;
}

/** Page title on the sage page (30/800), an optional subtitle and a back row. After the page scrolls 8 px a glass bar with the small title appears (never on top of the big one). */
export function PageHead({ heading, subtitle, back, backText }: { heading: ComponentChildren; subtitle?: string; back?: () => void; backText?: string }) {
  if (back !== undefined) return <AppBar heading={heading} subtitle={subtitle} back={{ label: backText ?? '', onClick: back }} />;   // dt-4: a page with a back button gets the one app bar; the sage page title below is for the screens with none (the gallery)
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY >= 8);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header class="ds-head">
      <div class="ds-topbar" data-shown={scrolled ? 'yes' : 'no'} aria-hidden={scrolled ? undefined : 'true'} data-testid="ds-topbar"><span>{heading}</span></div>
      {back !== undefined && <button type="button" class="ds-back" onClick={back}><Icon name="back" /><span>{backText}</span></button>}
      <h1 class="ds-title">{heading}</h1>
      {subtitle !== undefined && <p class="ds-subtitle">{subtitle}</p>}
    </header>
  );
}

/** A section heading inside a screen (22/800), optionally with a short note. */
export function SectionHead({ heading, note }: { heading: string; note?: string }) {
  return <div class="ds-section"><h2>{heading}</h2>{note !== undefined && <p>{note}</p>}</div>;
}
