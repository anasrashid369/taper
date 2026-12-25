import { mealSlotAt } from '@taper/core';

/** The meal slots food is logged under. Ids match the meal plan's; names stay neutral for every goal. */
export const SLOTS = [
  { id: 'breakfast', name: 'Breakfast' },
  { id: 'mid', name: 'Morning snack' },
  { id: 'lunch', name: 'Lunch' },
  { id: 'snack', name: 'Afternoon snack' },
  { id: 'dinner', name: 'Dinner' },
  { id: 'night', name: 'Before bed' },
] as const;

export const SLOT_IDS = SLOTS.map((s) => s.id) as [string, ...string[]];

const NAME = new Map<string, string>(SLOTS.map((s) => [s.id, s.name]));
export const slotName = (id: string) => NAME.get(id) ?? 'Other';

/** The slot for a time of day such as "13:05". */
export const slotAt = (time: string) => mealSlotAt(time);
