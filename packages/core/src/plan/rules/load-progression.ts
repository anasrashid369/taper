import { doneSets, suggestNextLoad } from '../../domain/training';
import { isDeloadActive } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';

/** Tells the lifter which exercises earned more weight, using double progression on the last session. */
export class LoadProgressionRule implements Rule {
  readonly id = 'load-progression';

  evaluate(ctx: PlanContext): Advice[] {
    if (isDeloadActive(ctx)) return [];
    const latest = new Map<string, { date: string; sets: ReturnType<typeof doneSets> }>();
    for (const s of [...ctx.sessions].sort((a, b) => a.date.localeCompare(b.date))) {
      for (const e of s.entries) {
        const sets = doneSets(e);
        if (sets.length) latest.set(e.exerciseId, { date: s.date, sets });
      }
    }
    const ready: string[] = [];
    for (const [id, last] of latest) {
      const info = ctx.catalogue.get(id);
      const range = ctx.repRanges.get(id);
      if (!info || !range || info.timed) continue;
      const s = suggestNextLoad(info, last.sets, range);
      if (s?.progress && s.nextWeightKg !== null) ready.push(`${info.name}: ${s.nextWeightKg} kg`);
    }
    if (!ready.length) return [];
    return [{
      id: 'add-weight',
      severity: 'act',
      title: ready.length === 1 ? 'One lift is ready for more weight' : `${ready.length} lifts are ready for more weight`,
      body: `You hit the top of the rep range on every set last time. Next session: ${ready.slice(0, 4).join('; ')}.`,
      action: { label: 'Open today’s session', action: { type: 'navigate', to: 'train' } },
    }];
  }
}
