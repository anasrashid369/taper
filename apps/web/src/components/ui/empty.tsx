import type { ReactNode } from 'react';

/** Nothing to show yet: say why in one line, and offer the one step that changes it. */
export function Empty({ title, children, action, className = '' }: { title: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={`rounded-card border border-dashed border-rule-strong/70 px-5 py-8 text-center sm:px-8 ${className}`}>
      <p className="display text-xl">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{children}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
