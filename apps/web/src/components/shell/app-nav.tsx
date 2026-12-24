'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_ITEMS } from './nav-items';

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || path.startsWith(`${href}/`);
}

/** Setting up a plan comes before the rest of the app, so its links are hidden until then. */
const useSettingUp = () => usePathname().startsWith('/onboarding');

/** Top bar links on wide screens. */
export function AppNav() {
  const active = useActive();
  if (useSettingUp()) return null;
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {NAV_ITEMS.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={active(n.href) ? 'page' : undefined}
          className="relative rounded-lg px-3 py-1.5 text-sm text-muted hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink after:absolute after:-bottom-[13px] after:left-1/2 after:h-[6px] after:w-[12px] after:-translate-x-1/2 after:bg-signature after:opacity-0 after:[clip-path:polygon(0_0,100%_0,50%_100%)] aria-[current=page]:after:opacity-100"
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * A bottom tab bar on phones, in thumb reach. Render it outside the sticky header:
 * the header's backdrop blur would make it the containing block for this fixed bar.
 */
export function MobileTabBar() {
  const active = useActive();
  if (useSettingUp()) return null;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md justify-around">
        {NAV_ITEMS.map((n) => (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={active(n.href) ? 'page' : undefined}
              className="flex min-w-16 flex-col items-center gap-0.5 px-2 py-2 text-[11px] text-muted aria-[current=page]:font-semibold aria-[current=page]:text-teal"
            >
              {n.icon}
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
