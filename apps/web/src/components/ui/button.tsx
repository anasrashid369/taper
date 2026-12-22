import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

/** `light` and `glass` are for text over photos, where theme colours cannot be relied on. */
export type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'light' | 'glass';
type Size = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 select-none';
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary shadow-sm hover:bg-primary/90',
  secondary: 'border border-rule-strong bg-surface text-ink hover:bg-sunk',
  ghost: 'text-ink hover:bg-sunk',
  danger: 'border border-bad/40 text-bad hover:bg-bad/10',
  light: 'bg-white text-slate-900 shadow-sm hover:bg-white/90',
  glass: 'border border-white/45 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20',
};
const sizes: Record<Size, string> = { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4', lg: 'h-12 px-6 text-base' };

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', extra = '') => `${base} ${variants[variant]} ${sizes[size]} ${extra}`;

export function Button({ variant, size, className = '', ...props }: ComponentProps<'button'> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className = '', children, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
