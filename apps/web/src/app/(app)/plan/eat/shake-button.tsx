'use client';
import { useTransition } from 'react';
import { Button, type Variant } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { reach } from '@/lib/reach';
import { logShake } from './actions';

/** One tap logs the whole shake; a toast confirms, since the button itself does not change. */
export function ShakeButton({ variant = 'primary', label = 'Log a shake' }: { variant?: Variant; label?: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button
      variant={variant}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await reach(logShake({}));
          toast(r.ok ? (r.message ?? 'Logged.') : r.error, r.ok ? 'good' : 'bad');
        })
      }
    >
      {pending ? 'Logging…' : label}
    </Button>
  );
}
