'use client';
import { forwardHeadAngle, type PostureResult } from '@taper/core';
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
  'not-side-on': 'That looks like a front or angled view. Stand side-on to the camera and take it again.',
};

export function PosturePanel() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const landmarker = useRef<Promise<ImageLandmarker> | null>(null);
  const [state, setState] = useState<State>({ kind: 'idle' });

  useEffect(() => () => void landmarker.current?.then((l) => l.close()).catch(() => {}), []);

  async function measure(file: File) {
    setState({ kind: 'working' });
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      landmarker.current ??= loadPose('IMAGE');
      const lm = await landmarker.current;
      const pose = lm.detect(img).landmarks[0] ?? null;
      const result = forwardHeadAngle(pose, img.naturalWidth / img.naturalHeight);
      draw(canvas.current, img, pose, result);
      setState({ kind: 'done', result });
    } catch {
      landmarker.current = null;
      setState({ kind: 'error', message: 'The posture check could not start. It may not be set up on this server.' });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const r = state.kind === 'done' ? state.result : null;

  return (
    <div className="space-y-4">
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
        <li>Stand side-on to the camera, relaxed, looking straight ahead.</li>
        <li>Keep your head, shoulders and hips in the photo. Fitted clothes help.</li>
        <li>For a fair comparison, use the same distance and stance each time.</li>
      </ul>
      <label className={buttonClass('primary', 'lg', 'cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal')}>
        {state.kind === 'working' ? 'Measuring…' : 'Choose or take a side photo'}
        <input
          type="file"
          accept="image/*"
          capture="environment"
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
              0° means your ear is straight above your shoulder. Compare it only with your own photos taken the same way. It is a camera estimate, not a
              clinical measurement, and it is not a diagnosis.
            </p>
          </div>
        )}
      </div>
      <p className="text-xs text-muted">The photo stays on this device. It is not uploaded or saved, and the angle is not stored.</p>
    </div>
  );
}

/** The photo with the measured ear-shoulder line, scaled to fit. */
function draw(c: HTMLCanvasElement | null, img: HTMLImageElement, pose: { x: number; y: number }[] | null, r: PostureResult) {
  if (!c) return;
  const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = (c.width = Math.round(img.naturalWidth * scale));
  const h = (c.height = Math.round(img.naturalHeight * scale));
  const g = c.getContext('2d');
  if (!g) return;
  g.drawImage(img, 0, 0, w, h);
  if (!pose || !r.ok) return;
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
