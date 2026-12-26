'use client';
import { LIVE_CHECKS, type LiveCheckKind } from '@taper/core';
import { lazy, Suspense, useState } from 'react';
import { Button } from '@/components/ui/button';

/** Only downloaded when a check starts. */
const LiveCheck = lazy(() => import('./live-check'));

const KINDS = Object.keys(LIVE_CHECKS) as LiveCheckKind[];

export function FormCheckPanel() {
  const [kind, setKind] = useState<LiveCheckKind>(KINDS[0]!);
  const [on, setOn] = useState(false);
  const info = LIVE_CHECKS[kind];
  return (
    <div className="space-y-4">
      <label className="block text-sm">
        <span className="text-muted">Exercise</span>
        <select
          className="mt-1 block h-11 w-full max-w-sm rounded-[10px] border border-rule-strong/70 bg-raised px-3 text-ink"
          value={kind}
          onChange={(e) => setKind(e.target.value as LiveCheckKind)}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {LIVE_CHECKS[k].name}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm text-muted">Camera: {info.view === 'side' ? 'side-on to you' : info.view === 'front' ? 'facing you' : 'side-on or facing you'}, whole body in view.</p>
      {on ? (
        <Suspense fallback={<p className="text-sm text-muted">Loading the form check…</p>}>
          <LiveCheck kind={kind} />
          <Button variant="ghost" className="mt-2" onClick={() => setOn(false)}>
            Stop
          </Button>
        </Suspense>
      ) : (
        <Button onClick={() => setOn(true)}>Start camera</Button>
      )}
    </div>
  );
}
