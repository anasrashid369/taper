'use client';
import { useActionState, useState } from 'react';
import { FAT_PER_MEAL_CAP_G } from '@taper/core';
import { Button } from '@/components/ui/button';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { saveMealPrefs } from './actions';

export function MealPrefsForm({ lowFatMeals }: { lowFatMeals: boolean }) {
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(saveMealPrefs(fd)), null);
  const [on, setOn] = useState(lowFatMeals);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="lowFatMeals" value={on ? 'on' : 'off'} />
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="mt-1 size-4 accent-(--teal)" />
        <span>
          <span className="font-medium">Keep meals low in fat</span>
          <span className="mt-0.5 block text-sm text-muted">
            For a stomach that handles fat poorly, or if you simply prefer lighter meals. Fat drops to 20% of your calories, about {FAT_PER_MEAL_CAP_G} g
            a meal at most, and carbohydrate makes up the difference. Calories and protein stay the same.
          </span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending || on === lowFatMeals}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
        <p role="status" className={`text-sm ${state?.ok ? 'text-good' : 'text-bad'}`}>
          {state ? (state.ok ? state.message : state.error) : ''}
        </p>
      </div>
    </form>
  );
}
