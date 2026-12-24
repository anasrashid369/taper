import type { PlanThresholds, SetTarget } from './types';

export const DEFAULT_THRESHOLDS: PlanThresholds = {
  underEatingRatio: 0.88,
  underProteinRatio: 0.85,
  minLoggedKcal: 600,
  minLoggedFoodDays: 4,
  minWeighIns: 8,
  scaleFromWeek: 3,
  slowMargin: 0.07,
  fastMargin: 0.15,
  stallWindow: 3,
  stallsForDeload: 2,
  weeksBeforeDeload: 6,
  deloadDays: 7,
  minSessionsForTrainingWeek: 2,
  minSleepHours: 7,
  lowVolumeRatio: 0.7,
  volumeFromPhase: 2,
  postureGainDeg: 3,
  taperGain: 0.03,
  snoozeDays: 7,
  bulkWindowWeeks: 3,
  bulkFastKg: 0.3,
  bulkMilestoneKg: 5,
  waistMarginCm: 0.5,
  noGainWeeks: 8,
};

/** Hard sets per muscle per week from Phase 2, with extra back and shoulder work for posture and shape. */
export const DEFAULT_SET_TARGETS: readonly SetTarget[] = [
  { group: 'lats', label: 'Lats', low: 12, high: 16 },
  { group: 'side', label: 'Side shoulders', low: 10, high: 14 },
  { group: 'chest', label: 'Chest', low: 10, high: 16 },
  { group: 'back', label: 'Mid back', low: 12, high: 16 },
  { group: 'biceps', label: 'Biceps', low: 8, high: 12 },
  { group: 'triceps', label: 'Triceps', low: 8, high: 12 },
  { group: 'abs', label: 'Abs', low: 6, high: 10 },
];

export function withThresholds(overrides: Partial<PlanThresholds>): PlanThresholds {
  return { ...DEFAULT_THRESHOLDS, ...overrides };
}
