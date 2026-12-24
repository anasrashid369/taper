'use server';
import { z } from 'zod';
import { safeAction } from '@/server/actions/safe-action';

/**
 * Step 2 of starting the demo. safeAction's requireContext fills a new demo account with
 * eight weeks of sample data (once per account), so when this returns the data is there
 * and opening Today only has to render it.
 */
export const prepareDemo = safeAction(z.object({}), async (_, { user }) => ({ ok: true, message: user.isDemo ? 'demo' : 'account' }));
