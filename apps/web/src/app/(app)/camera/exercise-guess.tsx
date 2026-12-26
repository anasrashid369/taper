'use client';
import { EXERCISE_LABELS, EXERCISE_MODEL, ExerciseRecognizer, type ExerciseGuess as Guess } from '@taper/core';
import { useCallback, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { inputClass } from '@/components/ui/field';
import { usePoseCamera, type Facing } from './use-pose-camera';

/*
 * Live exercise recognition (lazy chunk of the camera lab). Shows the model's guess, says "not sure"
 * when it is unsure, and lets the user correct it. A correction is kept on screen only: nothing is
 * stored or sent.
 */

export default function ExerciseGuess() {
  const [facing, setFacing] = useState<Facing>('user');
  return <Run key={facing} facing={facing} onSwitch={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))} />;
}

function Run({ facing, onSwitch }: { facing: Facing; onSwitch: () => void }) {
  const [guess, setGuess] = useState<Guess | null>(null);
  const [said, setSaid] = useState('');
  const shown = useRef(0);
  const id = useId();
  const make = useCallback((aspect: number) => {
    const r = new ExerciseRecognizer(EXERCISE_MODEL, aspect);
    return (t: number, pose: Parameters<ExerciseRecognizer['push']>[1]) => {
      const g = r.push(t, pose);
      if (t - shown.current > 0.25) {
        shown.current = t;
        setGuess(g);
      }
    };
  }, []);
  const { video, canvas, error, running } = usePoseCamera(facing, make, 'exercise guess');

  const label = guess?.label ?? null;
  const name = label ? EXERCISE_LABELS[label]?.name ?? label : null;
  const weak = label ? EXERCISE_LABELS[label]?.weak : false;
  const headline = error
    ? error
    : !running
      ? 'Starting the camera and loading the pose model (about 20 MB the first time).'
      : !label
        ? 'Do a few reps with your whole body in view.'
        : guess?.sure
          ? `Looks like: ${name}${weak ? ' (weak guess: this one is experimental)' : ''}`
          : `Not sure. Maybe ${name}?${weak ? ' (weak guess: this one is experimental)' : ''}`;

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-card bg-black">
        <video ref={video} playsInline muted aria-label="Camera preview" className={`block aspect-[4/3] w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`} />
        <canvas ref={canvas} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${facing === 'user' ? '-scale-x-100' : ''}`} />
      </div>
      <p role="status" aria-live="polite" className={`min-h-10 text-lg font-semibold ${error ? 'text-warn' : 'text-ink'}`}>
        {headline}
      </p>
      {said && (
        <p className="text-sm">
          You said it’s <span className="font-semibold">{EXERCISE_LABELS[said]?.name ?? said}</span>.
          {label && label !== said ? ` The camera guessed ${name}.` : ''}{' '}
          <button type="button" className="underline" onClick={() => setSaid('')}>
            Clear
          </button>
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <label htmlFor={`${id}-fix`} className="block text-sm font-medium">
            Wrong? Tell it what you’re doing
          </label>
          <select id={`${id}-fix`} value={said} onChange={(e) => setSaid(e.target.value)} className={inputClass}>
            <option value="">Choose…</option>
            {EXERCISE_MODEL.classes.map((c) => (
              <option key={c} value={c}>
                {EXERCISE_LABELS[c]?.name ?? c}
              </option>
            ))}
          </select>
        </div>
        <Button variant="secondary" onClick={onSwitch} disabled={!!error}>
          Switch camera
        </Button>
      </div>
    </div>
  );
}
