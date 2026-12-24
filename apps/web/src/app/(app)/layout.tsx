import Link from 'next/link';
import { Suspense } from 'react';
import { AppNav, MobileTabBar } from '@/components/shell/app-nav';
import { UserMenu } from '@/components/shell/user-menu';
import { Wordmark } from '@/components/ui/logo';
import { Toaster } from '@/components/ui/toast';
import { getCurrentUser } from '@/server/session';

async function Account() {
  const user = await getCurrentUser();
  return user ? <UserMenu name={user.name} image={user.image} isDemo={user.isDemo} /> : null;
}

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <Toaster>
      <div className="min-h-screen pb-24 md:pb-10">
        <header className="sticky top-0 z-30 border-b border-rule bg-paper/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/today" aria-label="Taper, today">
              <Wordmark />
            </Link>
            <AppNav />
            <Suspense fallback={<div className="h-9 w-9 rounded-full bg-sunk" />}>
              <Account />
            </Suspense>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
          {children}
        </main>
        <MobileTabBar />
      </div>
    </Toaster>
  );
}
