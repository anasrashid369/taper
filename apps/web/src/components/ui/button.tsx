import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

/** `light` and `glass` are for text over photos, where theme colours cannot be relied on. */
export type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'light' | 'glass';
type Size = 'sm' | 'md' | 'lg';

/*
 * Hover and press only change opacity and transform: a white veil fades in over the fill
 * (::after), and the button sinks 1px on press. Nothing animates colour or layout.
 */
const base =
  'relative isolate inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold select-none whitespace-nowrap ' +
  'transition-[transform,opacity] duration-150 ease-[var(--ease-out)] active:translate-y-px ' +
  'after:pointer-events-none after:absolute after:inset-0 after:-z-0 after:rounded-[inherit] after:bg-white after:opacity-0 after:transition-opacity after:duration-150 hover:after:opacity-[0.07] ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:after:opacity-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';
const variants: Record<Variant, string> = {
  primary:
    'bg-signature text-on-primary hover:after:opacity-[0.16] disabled:bg-none disabled:bg-raised disabled:text-muted disabled:opacity-100 aria-disabled:bg-none aria-disabled:bg-raised aria-disabled:text-muted aria-disabled:opacity-100',
  secondary: 'border border-rule-strong/70 bg-raised text-ink',
  ghost: 'text-ink',
  danger: 'border border-bad/50 text-bad',
  light: 'bg-white text-slate-900 shadow-sm',
  glass: 'border border-white/45 bg-white/10 text-white backdrop-blur-sm',
};
const sizes: Record<Size, string> = { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4 text-[15px]', lg: 'h-12 px-6 text-base' };

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', extra = '') =>
  `${base} ${variants[variant]} ${sizes[size]} ${extra}`;

export function Button({ variant, size, className = '', ...props }: ComponentProps<'button'> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className = '',
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
