'use client';
import { forwardHeadAngle, type PosePoint, type PostureResult } from '@taper/core';
import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { loadPose, type ImageLandmarker } from '@/lib/pose';

/*
 * Side-view posture photo. The photo is read in this tab, measured, drawn on a canvas and dropped
 * when you leave: it is never uploaded or saved. Shows the angle only, with no rating.
 */

type State = { kind: 'idle' } | { kind: 'working' } | { kind: 'done'; result: PostureResult } | { kind: 'error'; message: string };

const REASONS: Record<Exclude<PostureResult, { ok: true }>['reason'], string> = {
  'no-person': 'No person was found in that photo. Use a photo of you standing, head to hips in view.',
  'not-visible': 'Your ear, shoulder, hip or face could not be seen clearly. Use a sharper, well-lit photo with your head to hips in view.',
  'not-side-on': 'That looks like a front or angled view, or your face is turned to the camera. Stand side-on, look straight ahead, and take it again.',
  'not-upright': 'You do not look upright in that photo, or it is rotated. Stand up straight, hold the phone upright, and take it again.',
};

export function PosturePanel() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const landmarker = useRef<ImageLandmarker | null>(null);
  const alive = useRef(true);
  const [state, setState] = useState<State>({ kind: 'idle' });

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      landmarker.current?.close();
      landmarker.current = null;
    };
  }, []);

  async function measure(file: File) {
    setState({ kind: 'working' });
    const url = URL.createObjectURL(file);
    const img = new Image();
    try {
      img.src = url;
      await img.decode();
    } catch {
      setState({ kind: 'error', message: 'That image could not be read. Try a JPEG or PNG photo.' });
      return;
    } finally {
      URL.revokeObjectURL(url);
    }
    // Measure the canvas, not the <img>: the drawn frame (with the photo's rotation applied) is what gets measured.
    const c = drawPhoto(canvas.current, img);
    if (!c) return setState({ kind: 'error', message: 'This browser cannot draw the photo.' });
    try {
      landmarker.current ??= await loadPose('IMAGE');
    } catch {
      if (alive.current) setState({ kind: 'error', message: 'The posture check could not start. It may not be set up on this server.' });
      return;
    }
    if (!alive.current || !landmarker.current) return;
    const pose = landmarker.current.detect(c).landmarks[0] ?? null;
    const result = forwardHeadAngle(pose, c.width / c.height);
    if (pose && result.ok) drawLine(c, pose, result);
    setState({ kind: 'done', result });
  }

  const r = state.kind === 'done' ? state.result : null;

  return (
    <div className="space-y-4">
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
        <li>Stand side-on to the camera, relaxed, looking straight ahead. Ask someone to take it, or prop the phone up and use a timer.</li>
        <li>Keep your head, shoulders and hips in the photo. Fitted clothes help.</li>
      </ul>
      <label className={buttonClass('primary', 'lg', 'cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal')}>
        {state.kind === 'working' ? 'Measuring…' : 'Choose or take a side photo'}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={state.kind === 'working'}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void measure(f);
          }}
        />
      </label>

      <canvas ref={canvas} aria-hidden className={`block max-h-[28rem] w-auto max-w-full rounded-card ${r ? '' : 'hidden'}`} />

      <div role="status" aria-live="polite" className="min-h-6">
        {state.kind === 'working' && <p className="text-sm text-muted">Loading the pose model (about 20 MB the first time) and measuring…</p>}
        {state.kind === 'error' && <p className="text-sm font-medium text-warn">{state.message}</p>}
        {r && !r.ok && <p className="text-sm font-medium text-warn">{REASONS[r.reason]}</p>}
        {r?.ok && (
          <div>
            <p className="text-xs text-muted">Ear-to-shoulder angle from vertical</p>
            <p className="mt-1 display text-4xl tabular">
              {r.angle.toFixed(1)}°
              <span className="ml-2 font-sans text-sm font-normal tracking-normal text-muted">{r.angle >= 0 ? 'ear forward of shoulder' : 'ear behind shoulder'}</span>
            </p>
            <p className="mt-2 max-w-prose text-sm text-muted">
              0° means your ear is straight above your shoulder. This is a camera estimate, not a clinical measurement or a diagnosis. How much it varies
              between photos of the same posture has not been tested, so small changes may mean nothing.
            </p>
          </div>
        )}
      </div>
      <p className="text-xs text-muted">The photo stays on this device. It is not uploaded or saved, and the angle is not stored.</p>
    </div>
  );
}

/** Draws the photo, scaled to at most 900 px, and returns the canvas to measure. */
function drawPhoto(c: HTMLCanvasElement | null, img: HTMLImageElement): HTMLCanvasElement | null {
  if (!c) return null;
  const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  const g = c.getContext('2d');
  if (!g) return null;
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** The measured ear-shoulder line over the photo, with a dashed vertical for reference. */
function drawLine(c: HTMLCanvasElement, pose: PosePoint[], r: Extract<PostureResult, { ok: true }>) {
  const g = c.getContext('2d');
  if (!g) return;
  const w = c.width, h = c.height;
  const [ear, sh] = r.side === 'left' ? [pose[7]!, pose[11]!] : [pose[8]!, pose[12]!];
  const ex = ear.x * w, ey = ear.y * h, sx = sh.x * w, sy = sh.y * h;
  g.lineWidth = Math.max(3, w / 200);
  g.setLineDash([8, 6]);
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  g.moveTo(sx, sy);
  g.lineTo(sx, sy - Math.hypot(ex - sx, ey - sy) * 1.2);
  g.stroke();
  g.setLineDash([]);
  g.strokeStyle = '#2dd4bf';
  g.beginPath();
  g.moveTo(sx, sy);
  g.lineTo(ex, ey);
  g.stroke();
  for (const [x, y] of [[ex, ey], [sx, sy]] as const) {
    g.fillStyle = '#2dd4bf';
    g.beginPath();
    g.arc(x, y, Math.max(5, w / 120), 0, Math.PI * 2);
    g.fill();
  }
}
