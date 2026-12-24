'use client';
import { useRef, type PointerEvent, type ReactNode } from 'react';

/**
 * Pulls its child a few pixels towards the mouse. Only for the main landing calls to action,
 * only with a fine pointer (a mouse), and never when the visitor prefers reduced motion.
 */
export function Magnetic({ children, strength = 6, className = '' }: { children: ReactNode; strength?: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const allowed = () => window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches;

  function move(e: PointerEvent<HTMLSpanElement>) {
    if (e.pointerType !== 'mouse' || !el.current || !allowed()) return;
    const r = el.current.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    el.current.style.transform = `translate(${(dx * strength).toFixed(1)}px, ${(dy * strength * 0.6).toFixed(1)}px)`;
  }
  const reset = () => el.current && (el.current.style.transform = '');

  return (
    <span
      ref={el}
      onPointerMove={move}
      onPointerLeave={reset}
      className={`inline-block transition-transform duration-300 ease-[var(--ease-out)] ${className}`}
    >
      {children}
    </span>
  );
}
