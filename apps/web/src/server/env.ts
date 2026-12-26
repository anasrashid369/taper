import 'server-only';
import { z } from 'zod';

/** Validated server configuration. Optional integrations switch themselves off when their keys are missing. */
const schema = z.object({
  DATABASE_URL: z.string().url().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  /** Vision model for meal photos: "gemini" | "openai-compatible" | "none". */
  VISION_PROVIDER: z.enum(['gemini', 'openai-compatible', 'none']).default('none'),
  VISION_API_KEY: z.string().optional(),
  VISION_MODEL: z.string().optional(),
  VISION_BASE_URL: z.string().url().optional(),
  /** Experimental camera rep counter. Off unless set to "on"; keep it off in the public deployment. */
  CAMERA_COACH: z.enum(['on', 'off']).default('off'),
  /** Experimental on-device meal camera. Off unless set to "on"; keep it off in the public deployment. */
  MEAL_CAMERA: z.enum(['on', 'off']).default('off'),
});

const parsed = schema.parse(process.env);

if (process.env.NODE_ENV === 'production' && !parsed.BETTER_AUTH_SECRET) {
  throw new Error('BETTER_AUTH_SECRET must be set in production (32+ random characters).');
}

export const env = {
  ...parsed,
  BETTER_AUTH_SECRET: parsed.BETTER_AUTH_SECRET ?? 'dev-only-secret-do-not-use-in-production-0000',
  googleEnabled: Boolean(parsed.GOOGLE_CLIENT_ID && parsed.GOOGLE_CLIENT_SECRET),
  cameraCoach: parsed.CAMERA_COACH === 'on',
  mealCamera: parsed.MEAL_CAMERA === 'on',
};
