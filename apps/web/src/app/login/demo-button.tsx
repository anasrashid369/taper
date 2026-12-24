'use client';
import { useRouter } from 'next/navigation';
import { useId, useState, useTransition, type ReactNode } from 'react';
import { Magnetic } from '@/components/motion/magnetic';
import { Button, type Variant } from '@/components/ui/button';
import { prepareDemo } from './actions';

/**
 * Each step ends when real work ends, never on a timer:
 * the sign-in request returns, the server finishes the sample data, the Today page has rendered.
 */
const STEPS = [
  { short: 'Account', long: 'Creating your demo account' },
  { short: 'Sample data', long: 'Filling in eight weeks of sample data' },
  { short: 'Today', long: 'Opening your Today page' },
] as const;

type State = { step: -1 | 0 | 1 | 2; error: string | null };

/**
 * `beside` sits next to the button (a second call to action); `note` sits under the row and
 * gives its place to the progress while the demo starts, so nothing on the page jumps.
 */
export function DemoButton({
  size = 'md',
  variant = 'primary',
  magnetic = false,
  beside,
  note,
}: {
  size?: 'md' | 'lg';
  variant?: Variant;
  magnetic?: boolean;
  beside?: ReactNode;
  note?: ReactNode;
}) {
  const router = useRouter();
  const [{ step, error }, setState] = useState<State>({ step: -1, error: null });
  const [opening, startOpening] = useTransition();
  const progressId = useId();
  const current = opening ? 2 : step;
  const busy = current >= 0 && !error;

  async function start(from: 0 | 1 = 0) {
    if (from === 0) {
      setState({ step: 0, error: null });
      // The auth client is only needed once someone clicks, so it stays out of the landing page's first load.
      const { error: e } = await import('@/lib/auth-client')
        .then(({ signIn }) => signIn.anonymous())
        .catch(() => ({ error: { code: 'NETWORK', message: 'No connection to the server.' } }));
      // Already in a demo (an earlier visit left its session cookie): carry on with that one.
      if (e && e.code !== 'ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY') {
        setState({ step: 0, error: `Could not create the demo account. ${e.message ?? ''}`.trim() });
        return;
      }
    }
    setState({ step: 1, error: null });
    const res = await prepareDemo({}).catch(() => null);
    if (!res?.ok) {
      setState({ step: 1, error: 'Could not load the sample data. Your demo account is ready, so trying again picks up from here.' });
      return;
    }
    setState({ step: 2, error: null });
    startOpening(() => router.push('/today'));
  }

  const button = (
    <Button
      size={size}
      variant={variant}
      onClick={() => !busy && start(0)}
      aria-busy={busy}
      aria-describedby={busy ? progressId : undefined}
      className={busy ? 'cursor-progress' : ''}
    >
      {busy ? 'Starting…' : 'Try the demo'}
    </Button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {magnetic ? <Magnetic>{button}</Magnetic> : button}
        {beside}
      </div>
      {busy ? <Progress id={progressId} current={current} /> : !error && note}
      {error && (
        <div role="alert" className="mt-3 max-w-sm rounded-xl border border-bad/40 bg-surface p-3 text-sm">
          <p className="text-ink">{error}</p>
          <Button variant="secondary" size="sm" className="mt-2.5" onClick={() => start(step === 1 ? 1 : 0)}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

function Progress({ id, current }: { id: string; current: number }) {
  return (
    <div id={id} className="mt-3 w-full max-w-xs">
      <ol className="grid grid-cols-3 gap-1.5" aria-hidden>
        {STEPS.map((s, i) => (
          <li key={s.short} className="relative block h-1 overflow-hidden rounded-full bg-raised">
            {i < current && <span className="absolute inset-0 bg-teal" />}
            {i === current && <span className="absolute inset-y-0 left-0 w-2/5 animate-indeterminate rounded-full bg-signature" />}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-ink" aria-live="polite">
        <span className="text-muted tabular">
          {current + 1} of {STEPS.length} ·{' '}
        </span>
        {STEPS[current]!.long}
      </p>
    </div>
  );
}
