'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { signOut } from '@/lib/auth-client';

export function UserMenu({ name, image, isDemo }: { name: string; image: string | null; isDemo: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const initials = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-rule bg-sunk text-xs font-semibold">
        {/* eslint-disable-next-line @next/next/no-img-element -- 36px external avatar; optimising it is not worth a remote-image config */}
        {image ? <img src={image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : initials}
        <span className="sr-only">Account menu for {name}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-rule bg-surface p-1.5 shadow-lg" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          <p className="px-3 py-2 text-sm">
            {name}
            {isDemo && <span className="block text-xs text-muted">Demo account</span>}
          </p>
          <button
            role="menuitem"
            type="button"
            className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-sunk"
            onClick={async () => {
              await signOut();
              router.push('/');
              router.refresh();
            }}
          >
            {isDemo ? 'Leave the demo' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  );
}
