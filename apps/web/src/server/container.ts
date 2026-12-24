import 'server-only';
import { getDb } from './db/client';
import { drizzleRepositories } from './repositories/drizzle';
import type { Repositories } from './repositories/ports';
import { PlanService } from './services/plan-service';

/** Composition root: the only place that knows which concrete storage the services run on. */
export interface Services {
  repos: Repositories;
  plan: PlanService;
  /** Runs `work` in one database transaction: all of it is saved, or none of it. Also one disk flush instead of many. */
  transaction<T>(work: (repos: Repositories) => Promise<T>): Promise<T>;
}

const g = globalThis as unknown as { __taperServices?: Promise<Services> };

export function getServices(): Promise<Services> {
  g.__taperServices ??= getDb().then((db) => {
    const repos = drizzleRepositories(db);
    return {
      repos,
      plan: new PlanService(repos),
      // A transaction has the same query API as the database, so the same repositories run on it.
      transaction: (work) => db.transaction((tx) => work(drizzleRepositories(tx as unknown as typeof db))),
    };
  });
  return g.__taperServices;
}
