import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Wordmark } from '@/components/ui/logo';
import { env } from '@/server/env';
import { DemoButton } from './demo-button';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5 py-12">
      <Link href="/" className="mb-10 self-start" aria-label="Taper home">
        <Wordmark />
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Welcome</h1>
      <p className="mt-2 mb-8 text-muted">Sign in to keep your weight, meals and plan in one place.</p>
      <Suspense>
        <LoginForm google={env.googleEnabled} />
      </Suspense>
      <div className="mt-8 border-t border-rule pt-6">
        <p className="mb-3 text-sm text-muted">Just looking? The demo has eight weeks of sample data.</p>
        <DemoButton variant="secondary" />
      </div>
    </main>
  );
}
