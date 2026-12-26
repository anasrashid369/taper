/*
 * Forward-head angle from one side-on photo, ported from the v0 app's posture check (side view only).
 * It measures the angle between the ear-to-shoulder line and vertical: 0 means the ear is straight
 * above the shoulder, positive means it sits forward. It is a measurement for comparing your own
 * photos over time, not a rating: the v0 good/watch/work thresholds had no source and were dropped.
 * MediaPipe's ear and shoulder points are not the clinical tragus and C7 markers, so the number is
 * not comparable to a clinical craniovertebral angle. How much it varies between photos of the same
 * posture has not been measured.
 */
import type { PosePoint } from './squat-counter';

export const POSTURE_SETTINGS = {
  /** Ear, shoulder and hip on the measured side must be at least this visible. */
  minVisibility: 0.5,
  /** Side-on check: the gap between the two shoulders, as a share of torso length, must be below this. */
  maxShoulderGap: 0.35,
  /** Upright check: how far the hip sits below the shoulder, as a share of torso length (0.5 is about 60 degrees from vertical). */
  minUpright: 0.5,
  /** The nose sets which way the person faces. */
  minNoseVisibility: 0.3,
  /** The nose must sit at least this far in front of the ear, as a share of torso length, to tell the facing direction. */
  minNoseOffset: 0.08,
} as const;

const SIDES = {
  left: { ear: 7, shoulder: 11, hip: 23 },
  right: { ear: 8, shoulder: 12, hip: 24 },
} as const;

export type PostureResult =
  | { ok: true; angle: number; side: 'left' | 'right'; facing: 'left' | 'right' }
  | { ok: false; reason: 'no-person' | 'not-visible' | 'not-side-on' | 'not-upright' };

const vis = (p: PosePoint | undefined) => p?.visibility ?? 0;

/**
 * @param pose MediaPipe's 33 landmarks in normalised image coordinates, or null when nobody was found.
 * @param aspect Image width divided by height, so x and y are measured in the same units.
 */
export function forwardHeadAngle(pose: PosePoint[] | null, aspect: number): PostureResult {
  if (!pose || pose.length < 25) return { ok: false, reason: 'no-person' };
  const score = (s: keyof typeof SIDES) => vis(pose[SIDES[s].ear]) + vis(pose[SIDES[s].shoulder]) + vis(pose[SIDES[s].hip]);
  const side = score('left') >= score('right') ? 'left' : 'right';
  const ids = SIDES[side];
  const other = SIDES[side === 'left' ? 'right' : 'left'];
  const at = (i: number) => ({ x: pose[i]!.x * aspect, y: pose[i]!.y });
  if ([ids.ear, ids.shoulder, ids.hip].some((i) => vis(pose[i]) < POSTURE_SETTINGS.minVisibility)) return { ok: false, reason: 'not-visible' };

  const ear = at(ids.ear), sh = at(ids.shoulder), hip = at(ids.hip);
  const torso = Math.hypot(sh.x - hip.x, sh.y - hip.y);
  if (torso === 0) return { ok: false, reason: 'not-visible' };
  // Standing upright: shoulder above hip with the torso within about 60 degrees of vertical, and the ear above
  // the shoulder. Rotated or lying-down images otherwise give angles near 180 degrees.
  if ((hip.y - sh.y) / torso < POSTURE_SETTINGS.minUpright || ear.y >= sh.y) return { ok: false, reason: 'not-upright' };
  const gap = Math.abs(at(other.shoulder).x - sh.x) / torso;
  if (gap > POSTURE_SETTINGS.maxShoulderGap) return { ok: false, reason: 'not-side-on' };

  // Facing: the nose sits in front of the ear. Without it the direction, and so the sign, is a guess.
  if (vis(pose[0]) < POSTURE_SETTINGS.minNoseVisibility) return { ok: false, reason: 'not-visible' };
  // A nose almost level with the ear means the face is turned towards the camera: the direction is noise.
  const noseOffset = at(0).x - ear.x;
  if (Math.abs(noseOffset) / torso < POSTURE_SETTINGS.minNoseOffset) return { ok: false, reason: 'not-side-on' };
  const dir = Math.sign(noseOffset);
  const angle = (Math.atan2((ear.x - sh.x) * dir, sh.y - ear.y) * 180) / Math.PI;
  return { ok: true, angle, side, facing: dir > 0 ? 'right' : 'left' };
}
