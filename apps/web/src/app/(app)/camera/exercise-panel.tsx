'use client';
import { EXERCISE_TESTED } from '@taper/core';
import { lazy, Suspense, useState } from 'react';
import { Button } from '@/components/ui/button';

/** Only downloaded when the camera starts. */
const ExerciseGuess = lazy(() => import('./exercise-guess'));

export function ExercisePanel() {
  const [on, setOn] = useState(false);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Guesses squat, push-up, biceps curl or bent-over row from your movement. Hip hinge is a weak, experimental guess. Camera: from the front, the side or at an angle, whole body in view.
      </p>
      {on ? (
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
          <ExerciseGuess />
          <Button variant="ghost" className="mt-2" onClick={() => setOn(false)}>
            Stop
          </Button>
        </Suspense>
      ) : (
        <Button onClick={() => setOn(true)}>Start camera</Button>
      )}
      <p className="text-xs text-muted">{EXERCISE_TESTED} Video stays on this device; nothing is recorded or uploaded.</p>
    </div>
  );
}
