'use client';
import { LIVE_CHECKS, makeLiveCheck, type LiveCheckKind, type LiveSnapshot, type PosePoint } from '@taper/core';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cameraError, loadPose, type VideoLandmarker } from '@/lib/pose';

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
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  // A new camera or exercise starts a fresh run: remount rather than reset state by hand.
  return (
    <Run key={`${kind}-${facing}`} kind={kind} facing={facing} onSwitch={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))} />
  );
}

function Run({ kind, facing, onSwitch }: { kind: LiveCheckKind; facing: 'user' | 'environment'; onSwitch: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [snap, setSnap] = useState<LiveSnapshot | null>(null);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let frame = 0;
    let lm: VideoLandmarker | null = null;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('nocamera');
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        stream = s;
        const v = video.current;
        // Stopped while the permission prompt was open: the cleanup below already ran, so stop here.
        if (stopped || !v) return stopTracks(s);
        v.srcObject = stream;
        await v.play();
        lm = await loadPose('VIDEO');
        if (stopped) return lm.close();
        const check = makeLiveCheck(kind, v.videoWidth / v.videoHeight || 4 / 3);
        setRunning(true);
        let shown = 0;
        const tick = () => {
          if (stopped || !lm) return;
          if (v.readyState >= 2) {
            try {
              const now = performance.now();
              const pose = lm.detectForVideo(v, now).landmarks[0] ?? null;
              const s = check.push(now / 1000, pose);
              draw(canvas.current, v, pose);
              if (now - shown > 150) {
                shown = now;
                setSnap(s);
              }
            } catch (e) {
              stopTracks(stream);
              setError(cameraError(e, 'form check'));
              return;
            }
          }
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      } catch (e) {
        stopTracks(stream);
        if (!stopped) setError(cameraError(e, 'form check'));
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      lm?.close();
      stopTracks(stream);
    };
  }, [kind, facing]);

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

function stopTracks(s: MediaStream | null) {
  s?.getTracks().forEach((t) => t.stop());
}

const BONES: Array<[number, number]> = [
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [27, 31],
  [28, 32],
];

/** The skeleton over the preview. The video is object-cover, so map normalised coordinates onto the cropped box. */
function draw(c: HTMLCanvasElement | null, v: HTMLVideoElement, pose: PosePoint[] | null) {
  if (!c) return;
  const w = (c.width = c.clientWidth),
    h = (c.height = c.clientHeight);
  const g = c.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  if (!pose) return;
  const scale = Math.max(w / v.videoWidth, h / v.videoHeight),
    dx = (w - v.videoWidth * scale) / 2,
    dy = (h - v.videoHeight * scale) / 2;
  g.lineWidth = 4;
  g.strokeStyle = '#2dd4bf';
  for (const [a, b] of BONES) {
    const pa = pose[a],
      pb = pose[b];
    if (!pa || !pb || (pa.visibility ?? 1) < 0.5 || (pb.visibility ?? 1) < 0.5) continue;
    g.beginPath();
    g.moveTo(pa.x * v.videoWidth * scale + dx, pa.y * v.videoHeight * scale + dy);
    g.lineTo(pb.x * v.videoWidth * scale + dx, pb.y * v.videoHeight * scale + dy);
    g.stroke();
  }
}
