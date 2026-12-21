import 'server-only';
import { getDb } from './db/client';
import { drizzleRepositories } from './repositories/drizzle';
import type { Repositories } from './repositories/ports';
import { PlanService } from './services/plan-service';

/** Composition root: the only place that knows which concrete storage the services run on. */
export interface Services {
  repos: Repositories;
  plan: PlanService;
}

const g = globalThis as unknown as { __taperServices?: Promise<Services> };

export function getServices(): Promise<Services> {
  g.__taperServices ??= getDb().then((db) => {
    const repos = drizzleRepositories(db);
    return { repos, plan: new PlanService(repos) };
  });
  return g.__taperServices;
}
