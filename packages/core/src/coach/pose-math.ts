/*
 * Small geometry helpers shared by the camera form checks. Points are MediaPipe's normalised image
 * coordinates; x is multiplied by the aspect ratio (width / height) so both axes use the same unit.
 */
import type { PosePoint } from './squat-counter';

export interface Pt {
  x: number;
  y: number;
}

/** MediaPipe Pose landmark indices, by side. */
export const LM = {
  nose: 0,
  l: { ear: 7, shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 },
  r: { ear: 8, shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 },
} as const;

export type Side = 'l' | 'r';
export type Joint = keyof (typeof LM)['l'];

export const visOf = (p: PosePoint | undefined) => p?.visibility ?? 0;

export function pt(pose: PosePoint[], i: number, aspect: number): Pt {
  const p = pose[i]!;
  return { x: p.x * aspect, y: p.y };
}

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** Angle at b, in degrees, between b->a and b->c. */
export function angleAt(a: Pt, b: Pt, c: Pt): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y }, v2 = { x: c.x - b.x, y: c.y - b.y };
  const n = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
  if (n === 0) return NaN;
  return (Math.acos(Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / n))) * 180) / Math.PI;
}

/** Angle of the line from `from` to `to` away from straight up, in degrees (0..180). */
export function fromVertical(from: Pt, to: Pt): number {
  return (Math.atan2(Math.abs(to.x - from.x), from.y - to.y) * 180) / Math.PI;
}

/** The better-seen side for the given joints, or null if neither side has them all above `minVis`. */
export function bestSide(pose: PosePoint[], joints: readonly Joint[], minVis: number): Side | null {
  const score = (s: Side) => joints.reduce((t, j) => t + visOf(pose[LM[s][j]]), 0);
  const ok = (s: Side) => joints.every((j) => visOf(pose[LM[s][j]]) >= minVis);
  const order: Side[] = score('l') >= score('r') ? ['l', 'r'] : ['r', 'l'];
  return order.find(ok) ?? null;
}

/** p-th percentile (0..1) of a list, by nearest rank. NaN for an empty list. */
export function percentile(xs: number[], p: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]!;
}
