'use client';
import type { PosePoint } from '@taper/core';
import { useEffect, useRef, useState } from 'react';
import { cameraError, loadPose, type VideoLandmarker } from '@/lib/pose';

/*
 * The camera and pose loop shared by the camera lab's live tools. Every frame stays in this tab:
 * nothing is recorded, stored or uploaded. The camera is released on every way out: unmount,
 * leaving while the permission prompt is open, a start-up error, or a model error mid-run.
 */

export type Facing = 'user' | 'environment';
/** Called once the camera runs, with its aspect ratio; returns the per-frame handler. */
export type MakeHandler = (aspect: number) => (t: number, pose: PosePoint[] | null) => void;

export function usePoseCamera(facing: Facing, makeHandler: MakeHandler, what: string) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  // The handler is chosen when the camera starts; later renders must not restart the camera.
  const make = useRef(makeHandler);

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
        const handle = make.current(v.videoWidth / v.videoHeight || 4 / 3);
        setRunning(true);
        const tick = () => {
          if (stopped || !lm) return;
          if (v.readyState >= 2) {
            try {
              const now = performance.now();
              const pose = lm.detectForVideo(v, now).landmarks[0] ?? null;
              handle(now / 1000, pose);
              draw(canvas.current, v, pose);
            } catch (e) {
              stopTracks(stream);
              setError(cameraError(e, what));
              return;
            }
          }
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      } catch (e) {
        stopTracks(stream);
        if (!stopped) setError(cameraError(e, what));
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      lm?.close();
      stopTracks(stream);
    };
  }, [facing, what]);

  return { video, canvas, error, running };
}

function stopTracks(s: MediaStream | null) {
  s?.getTracks().forEach((t) => t.stop());
}

const BONES: Array<[number, number]> = [
  [11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32],
];

/** The skeleton over the preview. The video is object-cover, so map normalised coordinates onto the cropped box. */
function draw(c: HTMLCanvasElement | null, v: HTMLVideoElement, pose: PosePoint[] | null) {
  if (!c) return;
  const w = c.clientWidth, h = c.clientHeight;
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const g = c.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  if (!pose) return;
  const scale = Math.max(w / v.videoWidth, h / v.videoHeight), dx = (w - v.videoWidth * scale) / 2, dy = (h - v.videoHeight * scale) / 2;
  g.lineWidth = 4;
  g.strokeStyle = '#2dd4bf';
  for (const [a, b] of BONES) {
    const pa = pose[a], pb = pose[b];
    if (!pa || !pb || (pa.visibility ?? 1) < 0.5 || (pb.visibility ?? 1) < 0.5) continue;
    g.beginPath();
    g.moveTo(pa.x * v.videoWidth * scale + dx, pa.y * v.videoHeight * scale + dy);
    g.lineTo(pb.x * v.videoWidth * scale + dx, pb.y * v.videoHeight * scale + dy);
    g.stroke();
  }
}
