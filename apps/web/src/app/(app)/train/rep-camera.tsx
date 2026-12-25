'use client';
import { SquatCounter, type CounterSnapshot, type PosePoint } from '@taper/core';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

/*
 * Experimental squat rep counter. Loaded only when the camera sheet opens (this file is a lazy chunk).
 * Every frame stays in this browser tab: nothing is recorded, stored or uploaded. The MediaPipe runtime
 * and pose model are served from /mediapipe/ (see scripts/setup-camera.mjs).
 */

const BASE = '/mediapipe';
const LEGS: Array<[number, number]> = [
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [23, 24],
];

type Phase = { kind: 'loading' } | { kind: 'running' } | { kind: 'error'; message: string };

const MESSAGES: Record<CounterSnapshot['status'], string> = {
  starting: 'Stand tall, side-on or facing the camera, with your whole body in view.',
  ready: 'Ready. Squat down until your hips are level with your knees.',
  moving: 'Keep going.',
  hidden: 'Can’t see you. Step back so your hips, knees and feet are all in view.',
};

export default function RepCamera({ onUse }: { onUse: (reps: number) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [snap, setSnap] = useState<CounterSnapshot | null>(null);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let frame = 0;
    let landmarker: { detectForVideo: (v: HTMLVideoElement, t: number) => { landmarks: PosePoint[][] }; close: () => void } | null = null;

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('nocamera');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        const v = video.current;
        if (stopped || !v) return;
        v.srcObject = stream;
        await v.play();

        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
        const files = await FilesetResolver.forVisionTasks(`${BASE}/wasm`);
        const options = (delegate: 'GPU' | 'CPU') => ({ baseOptions: { modelAssetPath: `${BASE}/pose_landmarker_lite.task`, delegate }, runningMode: 'VIDEO' as const, numPoses: 1 });
        landmarker = await PoseLandmarker.createFromOptions(files, options('GPU')).catch(() => PoseLandmarker.createFromOptions(files, options('CPU')));
        if (stopped) return landmarker.close();

        const counter = new SquatCounter(v.videoWidth / v.videoHeight || 4 / 3);
        setPhase({ kind: 'running' });
        let lastShown = 0;
        const tick = () => {
          if (stopped || !landmarker) return;
          if (v.readyState >= 2) {
            const now = performance.now();
            const pose = landmarker.detectForVideo(v, now).landmarks[0] ?? null;
            const s = counter.push(now / 1000, pose);
            draw(canvas.current, v, pose, s.sides.length > 0);
            // Re-render at most ~8 times a second; the drawing above runs every frame.
            if (now - lastShown > 120) {
              lastShown = now;
              setSnap({ ...s });
            }
          }
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      } catch (e) {
        if (stopped) return;
        const name = e instanceof Error ? e.name || e.message : '';
        setPhase({
          kind: 'error',
          message:
            name === 'NotAllowedError'
              ? 'Camera access was blocked. Allow it in your browser’s site settings, then open this again.'
              : name === 'nocamera' || name === 'NotFoundError'
                ? 'No camera was found on this device.'
                : 'The rep counter could not start. It may not be set up on this server. Log your reps by hand.',
        });
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      landmarker?.close();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  const reps = snap?.reps ?? 0;
  const message = phase.kind === 'loading' ? 'Starting the camera and loading the pose model (about 20 MB the first time).' : phase.kind === 'error' ? phase.message : MESSAGES[snap?.status ?? 'starting'];
  const hidden = snap?.status === 'hidden';

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        <span className="mr-2 rounded-full border border-warn/60 px-2 py-0.5 text-xs font-medium text-warn">Experimental</span>
        Counts full squats only. Video stays on this device; nothing is recorded or uploaded.
      </p>
      <div className="relative overflow-hidden rounded-card bg-black">
        <video ref={video} playsInline muted className={`block aspect-[4/3] w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`} aria-label="Camera preview" />
        <canvas ref={canvas} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${facing === 'user' ? '-scale-x-100' : ''}`} />
        <div className="absolute top-3 left-3 rounded-xl bg-black/65 px-4 py-2 text-white">
          <span className="block text-xs">Full reps</span>
          <span className="display text-4xl tabular" aria-hidden>
            {reps}
          </span>
        </div>
        {snap?.depth != null && !hidden && (
          <div className="absolute top-3 right-3 bottom-3 w-2.5 overflow-hidden rounded-full bg-white/25" aria-hidden>
            <div className="absolute inset-x-0 bottom-0 rounded-full bg-teal" style={{ height: `${Math.round(snap.depth * 100)}%` }} />
          </div>
        )}
      </div>
      <p role="status" aria-live="polite" className={`min-h-10 text-sm ${hidden || phase.kind === 'error' ? 'font-medium text-warn' : 'text-ink'}`}>
        <span className="sr-only">{reps} full reps. </span>
        {message}
        {snap && snap.shallow > 0 && ` Not counted, not deep enough: ${snap.shallow}.`}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => onUse(reps)} disabled={phase.kind !== 'running' || reps === 0}>
          Use {reps} rep{reps === 1 ? '' : 's'}
        </Button>
        <Button variant="secondary" onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))} disabled={phase.kind === 'error'}>
          Switch camera
        </Button>
      </div>
      <p className="text-xs text-muted">Not tested on real phone use. The count only fills in the set; check it before you save.</p>
    </div>
  );
}

/** Hips, knees and ankles over the preview: teal when the counter can use them. */
function draw(c: HTMLCanvasElement | null, v: HTMLVideoElement, pose: PosePoint[] | null, usable: boolean) {
  if (!c) return;
  const w = (c.width = c.clientWidth), h = (c.height = c.clientHeight);
  const g = c.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  if (!pose) return;
  // The video is object-cover: map normalised video coordinates onto the cropped box.
  const scale = Math.max(w / v.videoWidth, h / v.videoHeight), dx = (w - v.videoWidth * scale) / 2, dy = (h - v.videoHeight * scale) / 2;
  const at = (p: PosePoint) => [p.x * v.videoWidth * scale + dx, p.y * v.videoHeight * scale + dy] as const;
  g.lineWidth = 4;
  g.strokeStyle = usable ? '#2dd4bf' : '#f59e0b';
  for (const [a, b] of LEGS) {
    const pa = pose[a], pb = pose[b];
    if (!pa || !pb) continue;
    const [x1, y1] = at(pa), [x2, y2] = at(pb);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }
}
