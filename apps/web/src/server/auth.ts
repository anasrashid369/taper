import 'server-only';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { anonymous } from 'better-auth/plugins';
import { getDb } from './db/client';
import type { Database } from './db/connect';
import * as schema from './db/schema';
import { env } from './env';
import { moveUserData } from './services/account-service';

function createAuth(db: Database) {
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, { provider: 'pg', schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification } }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    socialProviders: env.googleEnabled ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET!, prompt: 'select_account' } } : {},
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24, cookieCache: { enabled: true, maxAge: 5 * 60 } },
    // Off only for the end-to-end suite, where every test signs in from the same IP.
    rateLimit: { enabled: process.env.AUTH_RATE_LIMIT !== 'off', window: 60, max: 100 },
    plugins: [
      anonymous({
        emailDomainName: 'demo.taper.app',
        generateName: () => 'Demo lifter',
        // A demo user who signs up keeps everything they logged.
        onLinkAccount: async ({ anonymousUser, newUser }) => moveUserData(db, anonymousUser.user.id, newUser.user.id),
      }),
      nextCookies(), // must stay last
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const g = globalThis as unknown as { __taperAuth?: Promise<Auth> };

export function getAuth(): Promise<Auth> {
  g.__taperAuth ??= getDb().then(createAuth);
  return g.__taperAuth;
}
