# AGENTS.md

Static (frontend-only) Next.js 16 export of Check-In Champions, deployed on Vercel.

## Architecture notes
- `next.config.ts` uses `output: "export"`; no route handlers, middleware, or server components with data.
- Pages still call `fetch("/api/...")`; `src/lib/local/api.ts` patches `window.fetch` and serves those
  routes in the browser using the services in `src/lib/api/*`.
- Persistence: `src/lib/local/store.ts` is a Prisma-compatible store backed by IndexedDB (Web Locks for cross-tab safety).
- Dynamic pages use query params (`/pack?id=`, `/tournament?id=`, `/duel/room?id=`, `/karaoke/room?id=`,
  `/tournament-history/view?id=`) because static export can't serve unknown `[id]` paths.
- Stripe: built-in sandbox checkout, or Payment Links via `NEXT_PUBLIC_STRIPE_LINK_*` (see documentation/STRIPE.md).

## Verify
```bash
npx tsc --noEmit
npm run lint          # 2 pre-existing react-hooks errors in src/app/karaoke/room/KaraokeRoomClient.tsx
npm run test
npm run build         # emits out/ and runs scripts/flatten-segment-prefetch.mjs
npm run preview &     # serves out/ on :3000
node scripts/e2e.mjs  # needs `npx playwright install chromium-headless-shell` once
```
