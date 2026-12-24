'use client';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState, useTransition, type ReactNode } from 'react';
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

/** Long enough for a slow phone on a slow network; past it, waiting longer helps nobody. */
const STEP_LIMIT_MS = { account: 20_000, data: 45_000, open: 25_000 } as const;

/**
 * What to tell someone when a step fails. Never the server's own words: they are written for
 * developers, and an empty or broken reply has none at all.
 */
function accountError(e: { code?: string; status?: number } | null): string {
  if (e?.code === 'TIMEOUT') return 'Creating the demo account is taking too long. Check your connection, then try again.';
  if (e?.code === 'NETWORK') return 'Could not reach Taper. Check your connection, then try again.';
  if (e?.status === 429) return 'Too many demos started from here in a short time. Wait a minute, then try again.';
  return 'Could not create the demo account. Something went wrong on our side, so please try again.';
}

/**
 * The auth client loads on first use, so it stays out of the landing page's first load. Pointing at or
 * focusing the button starts the download early; a failed download is forgotten so a retry fetches it again.
 */
let authClient: Promise<typeof import('@/lib/auth-client')> | null = null;
function loadAuth() {
  authClient ??= import('@/lib/auth-client').catch((e: unknown) => {
    authClient = null;
    throw e;
  });
  return authClient;
}

/** Resolves to `fallback` if `work` takes longer than `ms`. The work itself carries on; its result is ignored. */
function within<T, F>(work: Promise<T>, ms: number, fallback: F): Promise<T | F> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([work, new Promise<F>((done) => { timer = setTimeout(() => done(fallback), ms); })]).finally(() => clearTimeout(timer));
}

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
  // Each attempt has a number, so a step that answers after it timed out cannot move a newer attempt on.
  const attempt = useRef(0);
  const current = opening && !error ? 2 : step;
  const busy = current >= 0 && !error;

  async function start(from: 0 | 1 | 2 = 0) {
    const mine = ++attempt.current;
    const stale = () => attempt.current !== mine;
    if (from === 2) {
      // The account and data are there; only the page did not open. A full load is the surest way in.
      setState({ step: 2, error: null });
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load on purpose: the client-side navigation is what failed
      window.location.assign('/today');
      return;
    }
    if (from === 0) {
      setState({ step: 0, error: null });
      const timeout = new AbortController();
      const signedIn = loadAuth()
        .then(({ signIn }) => signIn.anonymous({ fetchOptions: { signal: timeout.signal } }))
        .then((r) => r.error, () => ({ code: 'NETWORK' as const }));
      const e = await within(signedIn, STEP_LIMIT_MS.account, { code: 'TIMEOUT' as const });
      if (e?.code === 'TIMEOUT') timeout.abort();
      if (stale()) return;
      // Already in a demo (an earlier visit left its session cookie): carry on with that one.
      if (e && e.code !== 'ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY') {
        setState({ step: 0, error: accountError(e) });
        return;
      }
    }
    setState({ step: 1, error: null });
    const res = await within(prepareDemo({}).catch(() => null), STEP_LIMIT_MS.data, 'timeout' as const);
    if (stale()) return;
    if (res === 'timeout' || !res?.ok) {
      const why = res === 'timeout' ? 'The sample data is taking too long.' : 'Could not load the sample data.';
      setState({ step: 1, error: `${why} Your demo account is ready, so trying again picks up from here.` });
      return;
    }
    setState({ step: 2, error: null });
    startOpening(() => router.push('/today'));
    // A navigation that never lands (a dropped connection, a stalled page) must not leave the button spinning.
    setTimeout(() => {
      if (!stale() && window.location.pathname !== '/today') {
        setState({ step: 2, error: 'Your demo is ready, but the Today page did not open.' });
      }
    }, STEP_LIMIT_MS.open);
  }

  const button = (
    <Button
      size={size}
      variant={variant}
      onClick={() => !busy && start(0)}
      onPointerEnter={() => void loadAuth().catch(() => {})}
      onFocus={() => void loadAuth().catch(() => {})}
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
          <Button variant="secondary" size="sm" className="mt-2.5" onClick={() => start(step === -1 ? 0 : step)}>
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
