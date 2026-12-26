import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Card, CardHeader } from '@/components/ui/card';
import { env } from '@/server/env';
import { requireContext } from '@/server/session';
import { ExercisePanel } from './exercise-panel';
import { FormCheckPanel } from './form-check-panel';
import { PosturePanel } from './posture-panel';

export const metadata: Metadata = { title: 'Camera lab' };

/** Experimental camera tools. The whole page exists only when CAMERA_COACH=on; keep it off in the public deployment. */
export default function CameraPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <CameraLab />
    </Suspense>
  );
}

function Badge() {
  return <span className="rounded-full border border-warn/60 px-2 py-0.5 text-xs font-medium text-warn">Experimental</span>;
}

async function CameraLab() {
  await requireContext();
  if (!env.cameraCoach) notFound();

  return (
    <div className="max-w-3xl space-y-8 pb-16">
      <header>
        <h1 className="display text-3xl">Camera lab</h1>
        <p className="mt-3 max-w-prose text-sm text-muted">
          Experimental tools that read your body position from the camera. Everything runs in this browser tab: photos and video never leave your device,
          and nothing here is saved. They are not tested on real phone use.
        </p>
      </header>

      <Card aria-labelledby="guess-h">
        <CardHeader title={<span id="guess-h">Which exercise is this?</span>} eyebrow={<Badge />} />
        <ExercisePanel />
      </Card>

      <Card aria-labelledby="form-h">
        <CardHeader title={<span id="form-h">Live form check</span>} eyebrow={<Badge />} />
        <FormCheckPanel />
      </Card>

      <Card aria-labelledby="posture-h">
        <CardHeader title={<span id="posture-h">Posture photo, side view</span>} eyebrow={<Badge />} />
        <PosturePanel />
      </Card>
    </div>
  );
}
