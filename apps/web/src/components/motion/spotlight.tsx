'use client';
import type { ComponentProps, PointerEvent } from 'react';

/**
 * For cards that can be clicked: a soft light follows the pointer and the card lifts 2px.
 * The light is a fixed gradient whose position comes from CSS variables, and it fades in
 * with opacity, so nothing but opacity and transform ever animates.
 */
export const spotlightClass =
  'group/spot relative isolate overflow-hidden transition-transform duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ' +
  'before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:opacity-0 before:transition-opacity before:duration-200 hover:before:opacity-100 ' +
  'before:bg-[radial-gradient(320px_circle_at_var(--x,50%)_var(--y,50%),rgb(85_209_196/0.10),transparent_70%)]';

export function trackPointer(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
}

/** A clickable surface with the spotlight. Renders a button; wrap links with `spotlightClass` and `trackPointer` instead. */
export function SpotlightButton({ className = '', ...props }: ComponentProps<'button'>) {
  return <button type="button" onPointerMove={trackPointer} className={`${spotlightClass} ${className}`} {...props} />;
}
