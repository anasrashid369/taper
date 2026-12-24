'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Section tabs as plain links: each tab is its own page, so it can be shared and reloaded. */
export function TabLinks({ label, tabs }: { label: string; tabs: ReadonlyArray<{ href: string; label: string }> }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto rounded-xl bg-sunk p-1">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={path === t.href ? 'page' : undefined}
          className="flex-1 rounded-lg px-3 py-1.5 text-center text-sm whitespace-nowrap text-muted hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:font-medium aria-[current=page]:text-ink aria-[current=page]:shadow-sm"
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
