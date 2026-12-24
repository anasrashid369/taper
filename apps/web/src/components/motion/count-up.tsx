'use client';
import { useEffect, useRef } from 'react';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const fmt = (n: number, decimals: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/**
 * A number that counts to its new value when it changes. The server renders the final value,
 * so the page reads correctly before JavaScript loads and for screen readers (which only hear the result).
 * Pass `from` to count up once on mount, for a single orchestrated moment.
 */
export function CountUp({
  value,
  from,
  decimals = 0,
  duration = 600,
  className = '',
}: {
  value: number;
  from?: number;
  decimals?: number;
  duration?: number;
  className?: string;
}) {
  const format = (n: number) => fmt(n, decimals);
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef(from ?? value);

  useEffect(() => {
    const node = el.current;
    const start = shown.current;
    if (!node) return;
    if (start === value || reducedMotion()) {
      shown.current = value;
      node.textContent = format(value);
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      shown.current = start + (value - start) * easeOut(t);
      node.textContent = format(shown.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- format only depends on decimals
  }, [value, duration, decimals]);

  return (
    <span ref={el} className={`tabular ${className}`}>
      {format(value)}
    </span>
  );
}
