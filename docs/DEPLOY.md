# Deployment checklist

For the public demo. The plan is Vercel for the app and Neon for Postgres. No deployment has been tried from this branch yet, so treat every step as unverified until it has been done once.

## Before the first deploy

1. **Database.** Create a Neon Postgres database and copy its pooled connection string.
   - The embedded PGlite database writes to `apps/web/.data/`, which does not persist on Vercel. Production must set `DATABASE_URL`.
2. **Migrations.** The app does not migrate Postgres on start. PGlite migrates itself; Postgres does not. Run this from your machine:
   ```bash
   cd apps/web
   DATABASE_URL="postgres://…" npx drizzle-kit migrate   # PowerShell: $env:DATABASE_URL="…"; npx drizzle-kit migrate
   ```
   Run it again after every merge that adds a file under `apps/web/drizzle/`.
3. **Vercel project.** Import the GitHub repo and set the root directory to `apps/web`. Vercel should detect Next.js; check that the install runs at the monorepo root so `@taper/core` resolves.
4. **Environment variables** (Production and Preview):

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | Neon connection string (`?sslmode=require`) |
   | `BETTER_AUTH_SECRET` | 32+ random characters, new for production. The app refuses to start in production without it. |
   | `BETTER_AUTH_URL` | Your deployment's public URL, as shown under Domains in your Vercel project (for example `https://<your-project>.vercel.app`) |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional. Without them Google sign-in is hidden. Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google` |
   | `CAMERA_COACH` | **Leave unset** (defaults to off). The camera counter and the camera lab (`/camera`) stay off: `/camera` answers 404. |
   | `MEAL_CAMERA` | **Leave unset** (defaults to off). The food page then offers no photo option. |
   | `VISION_PROVIDER` | Leave unset (`none`). Nothing reads it; the meal camera runs on the device and does not use it. |

   Do not set `AUTH_RATE_LIMIT=off`. Only the browser tests use it.
5. **Node version.** Set Vercel's Node.js version to 20 or newer. The repo requires `>=20`.
6. **Branch.** Merge the reviewed branches into `main` first. CI runs lint, types, unit tests and browser tests on pull requests.
7. **Features that stay off.** These must not be enabled in the public deployment until they are tested:

   | Feature | State |
   |---|---|
   | Camera rep counter | Built. Stays off while `CAMERA_COACH` is unset. |
   | Camera lab: exercise recognition, live form checks, posture angle | Built, experimental, in `/camera`. Stays off while `CAMERA_COACH` is unset. Results: `docs/camera-tests.md`; the form checks are marked not ready or untested. |
   | Meal camera | Built, experimental. Stays off while `MEAL_CAMERA` is unset. About 78 MB download on first use; phone speed not measured. |

   Their runtimes and models are not in the repo or the deployment. `npm run camera:setup` and `npm run meal:setup` put them into git-ignored folders (`public/mediapipe/`, `public/ort/`, `public/siglip2/`) on a local machine only.

   Nothing needs to be switched off by hand.

## After deploying

- [ ] The landing page loads, and "Try the demo" reaches Today with sample data.
- [ ] Create an email account, sign out, sign in again.
- [ ] Log a weight, a food (`/food`) and a set (`/train`). Each shows on Today after a reload.
- [ ] `/train` on a squat day shows **no** "Count with camera" button, so the camera is off.
- [ ] Open `/mediapipe/wasm/vision_wasm_internal.wasm`, `/ort/ort.wasm.min.mjs` and `/siglip2/vision_model_q4.onnx`: each should 404, because none is deployed.
- [ ] `/camera` answers 404, and `/food` shows no "guess from a photo" link.
- [ ] Response headers include `X-Content-Type-Options: nosniff`, `Referrer-Policy` and `Permissions-Policy` (set in `next.config.ts`).
- [ ] `/api/health` answers.
- [ ] If Google sign-in is configured: sign in with Google once, and check you land back on the app.
- [ ] On Today, a suggestion that points to camera form or posture checks shows "…switched off here." in place of a link.
- [ ] The repo has no `private/`, `.env.local`, `.data/` or model files. `git ls-files | findstr /i "private .env.local .data mediapipe .onnx .task"` should print nothing.

## If something goes wrong

- **Bad deploy.** Promote the previous deployment in Vercel; Vercel calls this Instant Rollback. That rolls back the code only. A migration that has already run stays in the database, so migrations should only add things.
- **Leaked secret.** Set a new `BETTER_AUTH_SECRET` in Vercel and redeploy. Everyone is signed out. For a leaked `DATABASE_URL`, reset the database password in Neon, then update the variable.
- **Never commit secrets.** `.env.local` is ignored by git. Keep production values only in Vercel.

## Known gaps

- **No Content-Security-Policy yet.** Next.js inline scripts and the MediaPipe WebAssembly runtime need a tested policy (nonces, `wasm-unsafe-eval`). That is worth doing before inviting real users.
- **Auth hardening, waiting for a decision** (auth changes need approval first):
  - Server Actions check their input before checking you are signed in. A signed-out caller can see field errors, but no data.
  - The development fallback for `BETTER_AUTH_SECRET` is refused only when `NODE_ENV=production`. A preview server running in another mode would sign sessions with a public string. On Vercel, previews run in production mode, but set the secret for Preview anyway.
- **No error monitoring or log drain** is set up.
- **Neon free tier:** the database sleeps when idle, so the first request after a pause is slow. Not measured.
