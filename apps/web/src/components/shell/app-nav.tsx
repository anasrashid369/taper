'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_ITEMS } from './nav-items';

/** Top bar links on wide screens, a bottom tab bar on phones (thumb reach). */
export function AppNav() {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <>
      <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
        {NAV_ITEMS.map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined} className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-sunk hover:text-ink aria-[current=page]:bg-sunk aria-[current=page]:text-ink">
            {n.label}
          </Link>
        ))}
      </nav>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="mx-auto flex max-w-md justify-around">
          {NAV_ITEMS.map((n) => (
            <li key={n.href}>
              <Link href={n.href} aria-current={active(n.href) ? 'page' : undefined} className="flex min-w-16 flex-col items-center gap-0.5 px-2 py-2 text-[11px] text-muted aria-[current=page]:text-ink">
                {n.icon}
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
