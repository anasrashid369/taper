'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, type Variant } from '@/components/ui/button';
import { signIn } from '@/lib/auth-client';

/** Signs in as a throwaway demo user; the server fills the account with sample data on first visit. */
export function DemoButton({ size = 'md', variant = 'primary' }: { size?: 'md' | 'lg'; variant?: Variant }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const { error } = await signIn.anonymous();
    // Already in a demo (an earlier visit left its session cookie): open that one instead of failing.
    if (error?.code === 'ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY') {
      router.push('/today');
      return;
    }
    if (error) {
      setError(error.message ?? 'Could not start the demo. Try again.');
      setBusy(false);
      return;
    }
    router.push('/today');
  }

  return (
    <div>
      <Button size={size} variant={variant} onClick={start} disabled={busy} aria-busy={busy}>
        {busy ? 'Setting up your demo…' : 'Try the demo'}
      </Button>
      {error && (
        <p role="alert" className="mt-2 rounded-md bg-surface px-2 py-1 text-sm text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
