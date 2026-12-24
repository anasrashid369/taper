import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { getAuth } from './auth';
import { todayIn } from './clock';
import { getServices } from './container';
import { seedDemo } from './services/demo-seed';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isDemo: boolean;
}

/** The signed-in user, or null. Deduplicated per request. Reads headers, so callers sit behind <Suspense>. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const h = await headers(); // first: marks the render as request-time before any database work
  const auth = await getAuth();
  const s = await auth.api.getSession({ headers: h });
  if (!s) return null;
  const u = s.user as typeof s.user & { isAnonymous?: boolean | null };
  return { id: u.id, name: u.name, email: u.email, image: u.image ?? null, isDemo: Boolean(u.isAnonymous) };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

/** Requests for the same demo user on this server wait for one seeding run instead of racing it. */
const seeding = new Map<string, Promise<unknown>>();
function seedOnce(userId: string, run: () => Promise<unknown>) {
  let p = seeding.get(userId);
  if (!p) {
    p = run().finally(() => setTimeout(() => seeding.delete(userId), 60_000));
    seeding.set(userId, p);
  }
  return p;
}

/**
 * User, profile, services and the user's own "today": what most pages and actions need.
 * New accounts are sent to onboarding; demo accounts are filled with sample data on first use.
 */
export const requireContext = cache(async (opts: { onboarding?: boolean } = {}) => {
  const user = await requireUser();
  const services = await getServices();
  let profile = await services.repos.profiles.get(user.id);
  if (!profile.onboarded && user.isDemo) {
    await seedOnce(user.id, () => services.transaction((repos) => seedDemo(repos, user.id, todayIn(profile.timezone))));
    profile = await services.repos.profiles.get(user.id);
  }
  if (!profile.onboarded && !opts.onboarding) redirect('/onboarding');
  return { user, profile, services, today: todayIn(profile.timezone) };
});
