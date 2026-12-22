/** The Taper mark: a tapered torso drawn as two strokes, the waist in the accent colour. */
export function Logo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 26" className={className} fill="none" strokeWidth={2.4} strokeLinejoin="miter" strokeLinecap="square" aria-hidden>
      <path d="M3 5h20l-6 9" stroke="currentColor" />
      <path d="M9 14l-6-9M9 14h8l-2 8h-4z" stroke="var(--accent)" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2">
      <Logo />
      <span className="font-display font-semibold tracking-tight text-2xl leading-none">Taper</span>
    </span>
  );
}
