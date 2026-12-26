'use client';
import { LIVE_CHECKS, makeLiveCheck, type LiveCheckKind, type LiveSnapshot, type PosePoint } from '@taper/core';
import { useCallback, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { usePoseCamera, type Facing } from './use-pose-camera';

/*
 * Live form check. Every frame stays in this tab: nothing is recorded, stored or uploaded.
 * Loaded only when the user presses Start (this file is a lazy chunk of the camera lab).
 */

const STATUS: Record<LiveSnapshot['status'], string> = {
  starting: 'Stand tall with your whole body in view.',
  ready: 'Ready. Start your rep.',
  moving: 'Keep going.',
  hidden: 'Can’t see you well enough. Step back so your whole body is in view, in good light.',
  'not-side-on': 'Turn side-on to the camera for this check.',
  'not-front-on': 'Face the camera for this check.',
};

export default function LiveCheck({ kind }: { kind: LiveCheckKind }) {
  const [facing, setFacing] = useState<Facing>('user');
  // A new camera or exercise starts a fresh run: remount rather than reset state by hand.
  return (
    <Run key={`${kind}-${facing}`} kind={kind} facing={facing} onSwitch={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))} />
  );
}

function Run({ kind, facing, onSwitch }: { kind: LiveCheckKind; facing: Facing; onSwitch: () => void }) {
  const [snap, setSnap] = useState<LiveSnapshot | null>(null);
  const shown = useRef(0);
  const make = useCallback(
    (aspect: number) => {
      const check = makeLiveCheck(kind, aspect);
      return (t: number, pose: PosePoint[] | null) => {
        const s = check.push(t, pose);
        if (t - shown.current > 0.15) {
          shown.current = t;
          setSnap(s);
        }
      };
    },
    [kind],
  );
  const { video, canvas, error, running } = usePoseCamera(facing, make, 'form check');

  const info = LIVE_CHECKS[kind];
  const reps = snap?.reps ?? [];
  const last = reps.length ? reps[reps.length - 1]! : null;
  const message =
    error ||
    (!running ? 'Starting the camera and loading the pose model (about 20 MB the first time).' : STATUS[snap?.status ?? 'starting']);

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-card bg-black">
        <video
          ref={video}
          playsInline
          muted
          aria-label="Camera preview"
          className={`block aspect-[4/3] w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
        />
        <canvas
          ref={canvas}
          aria-hidden
          className={`pointer-events-none absolute inset-0 h-full w-full ${facing === 'user' ? '-scale-x-100' : ''}`}
        />
        <div className="absolute top-3 left-3 rounded-xl bg-black/65 px-4 py-2 text-white">
          <span className="block text-xs">Reps seen</span>
          <span className="display text-4xl tabular">{reps.length}</span>
        </div>
      </div>
      <p
        role="status"
        aria-live="polite"
        className={`min-h-10 text-sm ${error || snap?.status === 'hidden' || snap?.status?.startsWith('not-') ? 'font-medium text-warn' : 'text-ink'}`}
      >
        {message}
      </p>
      {last && (
        <div aria-live="polite" className="rounded-card border border-rule p-4">
          <p className="text-xs text-muted">Rep {reps.length}</p>
          {last.notes.length ? (
            <ul className="mt-1 space-y-1 text-sm">
              {last.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm">Nothing flagged on this rep.</p>
          )}
        </div>
      )}
      <Button variant="secondary" onClick={onSwitch} disabled={!!error}>
        Switch camera
      </Button>
      <p className="text-xs text-muted">
        {info.tested} Suggestions only, not a diagnosis. Video stays on this device; nothing is recorded or uploaded.
      </p>
    </div>
  );
}
