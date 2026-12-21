# @taper/web

The Next.js app. See the [root README](../../README.md) for the full picture.

```bash
cp .env.example .env.local   # optional: works without it
npm run dev                  # http://localhost:3000, embedded Postgres in .data/
npm test                     # server tests on an in-memory Postgres
npm run build && npm run test:e2e   # browser tests (desktop + phone)
```
