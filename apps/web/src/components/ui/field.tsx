import type { ComponentProps, ReactNode } from 'react';

/** `outline-none` must not be set here: in Tailwind 4 it would also cancel the focus ring below. */
export const inputClass =
  'h-11 w-full rounded-[10px] border border-rule-strong bg-sunk px-3 text-ink tabular placeholder:text-muted focus:border-teal focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal/60 aria-invalid:border-bad';

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string | undefined; children: ReactNode; htmlFor: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-sm text-bad" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}
