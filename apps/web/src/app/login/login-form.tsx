'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { signIn, signUp } from '@/lib/auth-client';
import { UNREACHABLE } from '@/lib/reach';

/** What to say when sign-in or sign-up fails. Never the server's own words. */
function authError(e: { code?: string | undefined; status?: number | undefined }): string {
  switch (e.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'Invalid email or password. Check both and try again.';
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'An account with this email already exists. Sign in instead.';
    case 'PASSWORD_TOO_SHORT':
      return 'Use at least 8 characters for your password.';
    case 'INVALID_EMAIL':
      return 'Enter a valid email address.';
  }
  if (e.status === 429) return 'Too many tries in a short time. Wait a minute, then try again.';
  return 'Something went wrong on our side. Please try again.';
}

/** Only allow same-site paths after login, so ?next= cannot redirect off-site. */
function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/today';
}

export function LoginForm({ google }: { google: boolean }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email')), password = String(f.get('password'));
    setBusy(true);
    setError(null);
    const res = await (mode === 'in' ? signIn.email({ email, password }) : signUp.email({ email, password, name: String(f.get('name') || email.split('@')[0]) })).catch(
      () => null,
    );
    if (!res || res.error) {
      setError(res ? authError(res.error) : UNREACHABLE);
      setBusy(false);
      return;
    }
    router.push(next);
  }

  return (
    <div className="space-y-6">
      {google && (
        <>
          <Button variant="secondary" size="lg" className="w-full" onClick={() => signIn.social({ provider: 'google', callbackURL: next })}>
            <GoogleIcon /> Continue with Google
          </Button>
          <p className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-rule after:h-px after:flex-1 after:bg-rule">or with email</p>
        </>
      )}
      <form onSubmit={submit} className="space-y-4" noValidate={false}>
        {mode === 'up' && (
          <Field label="Name" htmlFor="name">
            <Input id="name" name="name" autoComplete="name" required />
          </Field>
        )}
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="password" hint={mode === 'up' ? 'At least 8 characters.' : undefined}>
          <Input id="password" name="password" type="password" minLength={8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-bad">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
          {busy ? 'One moment…' : mode === 'in' ? 'Sign in' : 'Create account'}
        </Button>
      </form>
      <p className="text-center text-sm text-muted">
        {mode === 'in' ? 'New here?' : 'Already have an account?'}{' '}
        <button type="button" className="font-medium text-ink underline underline-offset-4" onClick={() => (setMode(mode === 'in' ? 'up' : 'in'), setError(null))}>
          {mode === 'in' ? 'Create an account' : 'Sign in'}
        </button>
      </p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6a5.1 5.1 0 0 1-2.2 3.3v2.8h3.6c2-1.9 3.2-4.7 3.2-8.2z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10l3.7-2.9z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  );
}
