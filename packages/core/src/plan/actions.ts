import type { Advice, PlanAction } from './types';

type CalorieOptions = Pick<Extract<PlanAction, { type: 'adjustCalories' }>, 'recheckInDays' | 'once'>;

/** A one-tap calorie change. Carbohydrate carries the change: about 4.3 kcal per gram once fibre is counted. */
export function calorieChange(deltaKcal: number, options: CalorieOptions = {}): NonNullable<Advice['action']> {
  const verb = deltaKcal > 0 ? 'Raise' : 'Lower';
  return {
    label: `${verb} target by ${Math.abs(deltaKcal)} kcal`,
    action: { type: 'adjustCalories', deltaKcal, deltaCarbsG: Math.round(deltaKcal / 4.3), ...options },
  };
}

export const carbsFor = (kcal: number): number => Math.round(Math.abs(kcal) / 4.3);
