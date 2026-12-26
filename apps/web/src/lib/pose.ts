'use client';
import type { PosePoint } from '@taper/core';

/*
 * Loads MediaPipe's pose landmarker from /mediapipe/ (copied there by scripts/setup-camera.mjs; not
 * deployed). Runs entirely in this tab: images and video frames never leave the device.
 */

export const POSE_BASE = '/mediapipe';

export interface ImageLandmarker {
  detect: (img: HTMLImageElement | HTMLCanvasElement) => { landmarks: PosePoint[][] };
  close: () => void;
}

export interface VideoLandmarker {
  detectForVideo: (v: HTMLVideoElement, t: number) => { landmarks: PosePoint[][] };
  close: () => void;
}

export function loadPose(mode: 'IMAGE'): Promise<ImageLandmarker>;
export function loadPose(mode: 'VIDEO'): Promise<VideoLandmarker>;
export async function loadPose(mode: 'IMAGE' | 'VIDEO'): Promise<ImageLandmarker | VideoLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
  const files = await FilesetResolver.forVisionTasks(`${POSE_BASE}/wasm`);
  const options = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: `${POSE_BASE}/pose_landmarker_lite.task`, delegate },
    runningMode: mode,
    numPoses: 1,
  });
  return PoseLandmarker.createFromOptions(files, options('GPU')).catch(() => PoseLandmarker.createFromOptions(files, options('CPU')));
}

/** A readable message for a camera or model start-up failure. */
export function cameraError(e: unknown, what: string): string {
  const name = e instanceof Error ? e.name || e.message : '';
  if (name === 'NotAllowedError') return 'Camera access was blocked. Allow it in your browser’s site settings, then try again.';
  if (name === 'nocamera' || name === 'NotFoundError') return 'No camera was found on this device.';
  return `The ${what} could not start. It may not be set up on this server.`;
}
