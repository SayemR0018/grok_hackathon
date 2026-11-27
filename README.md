# Check-In Champions

Live hotel inventory, turned into collectible cards, tournament drama, and bookable recommendations.

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Static](https://img.shields.io/badge/Static_Export-Frontend_Only-000000?style=for-the-badge&logo=vercel&logoColor=white)
![IndexedDB](https://img.shields.io/badge/IndexedDB-Local_Data-FF6F00?style=for-the-badge)
![Stripe](https://img.shields.io/badge/Stripe-Sandbox_Checkout-635BFF?style=for-the-badge&logo=stripe&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-Animation-0055FF?style=for-the-badge&logo=framer&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-Tested-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![Stay22](https://img.shields.io/badge/Stay22-Live_Inventory-00AEEF?style=for-the-badge)
![ElevenLabs](https://img.shields.io/badge/ElevenLabs-Voice_Optional-111111?style=for-the-badge)
![Gemini](https://img.shields.io/badge/Gemini-AI_Optional-8E75B2?style=for-the-badge&logo=google-gemini&logoColor=white)

Built at Hack the 6ix.

> **Static edition.** This fork runs entirely in the browser: no server, database, or secrets.
> `next build` emits a static site (`out/`) that deploys to Vercel as-is. Game data lives in
> IndexedDB, hotel inventory uses the deterministic mock provider, and coin purchases use a
> Stripe test-mode sandbox checkout (or real Stripe Payment Links if you configure them).

## Screenshots

| Landing | Dashboard |
| ------- | --------- |
| ![Landing page with hero copy and collectible hotel cards](documentation/screenshots/landing.png) | ![Dashboard with profile, stats, quick trip pack, and top pull](documentation/screenshots/dashboard.png) |

| Pack Selection | Pack Reveal |
| -------------- | ----------- |
| ![Pack selection screen with Trip Pack and Global Pack options](documentation/screenshots/pack-selection.png) | ![Pack reveal screen with five unopened hotel cards](documentation/screenshots/pack-reveal.png) |

| Collection | Tournament Broadcast |
| ---------- | -------------------- |
| ![Collection grid with owned hotel cards and filters](documentation/screenshots/collection.png) | ![Tournament broadcast screen with scorebug, pitch, momentum, and hotel cards](documentation/screenshots/tournament-broadcast.png) |

| Play Mode Selection | Coin Shop |
| ------------------- | --------- |
| ![Play mode selection screen with Trip Cup, Global Cup, and Duel tiles](documentation/screenshots/play-mode.png) | ![Coin shop screen with three coin pack purchase options](documentation/screenshots/coin-shop.png) |

## What It Does

Check-In Champions makes hotel booking feel like opening a pack, building a squad, and watching a tournament play out. A traveler searches a real trip, the app turns Stay22 inventory into hotel cards, and those cards compete in a World Cup style bracket. The champion is not just a fun winner. It is a real recommendation backed by a deterministic engine, stored evidence, and a live booking link.

The product is designed for people who do not want another flat list of hotel cards. It gives them a story, a collection, a reason to compare options, and a clear path to book.

## Why It Stands Out

- **Live bookable inventory:** Trip Packs are built from Stay22 search results for real dates, party size, and destination.
- **Game mechanics with a real recommendation underneath:** Cards, rarities, highlights, cups, coins, and duels make discovery fun without letting cosmetics decide the booking pick.
- **Deterministic engine:** The recommendation layer is replayable, testable, and separate from presentation logic.
- **Auditable results:** Searches, snapshots, tournaments, brackets, rewards, and explanations are stored so a result can be replayed.
- **Offline demo mode:** With no external keys, the app runs locally with mock Stay22 data and dev sign-in.
- **Optional presentation layer:** Captions always work. ElevenLabs voice and Gemini commentary selection can be enabled without changing recommendation authority.

## Core Features

- **Trip Packs:** Search a destination and dates, then mint five collectible hotel cards from live or mock inventory.
- **Global Packs:** Draw from a surprise destination around the world.
- **Hotel cards:** Cards show rarity, country flags, price, property details, and stats for Comfort, Amenities, Luxury, Value, Location, and Service.
- **Trip Cup:** Enter a card into a 16-team bracket against options from the same search. Adaptive questions shape the recommendation.
- **Global Cup:** A casual world tournament where one card faces hotels from different countries.
- **Duel Mode:** Real-time 1v1 squad duels with three-card lineups.
- **Champion results:** The winner screen shows booking evidence, match results, highlights, probabilities, and the Stay22 booking link.
- **Collection and dashboard:** Track cards owned, top pulls, pack count, bookable value, stats, and profile progress.
- **Coins and packs:** Stripe test-mode coin purchases drive the pack economy — a built-in sandbox checkout, or Stripe-hosted Payment Links when configured.
- **Sign-in:** Name-only demo sign-in stored in the browser. Each tab can be a different player, so two tabs can duel live.
- **Account reset:** Users can wipe their local game data from Settings.

## Tech Stack

| Area         | Technology                                                              |
| ------------ | ----------------------------------------------------------------------- |
| Frontend     | Next.js App Router, React 19, TypeScript, Tailwind CSS, Framer Motion   |
| "Backend"    | In-browser `/api/*` router (fetch shim) over the original service modules, Zod validation |
| Data         | IndexedDB via a small Prisma-compatible store (`src/lib/local/store.ts`) |
| Auth         | Name-only demo sessions (sessionStorage/localStorage)                   |
| Inventory    | Deterministic mock Stay22 inventory                                     |
| Payments     | Stripe test-mode sandbox checkout, optional Stripe Payment Links        |
| AI and audio | Deterministic question bank and caption-only commentary                 |
| Testing      | Vitest, Playwright, ESLint, TypeScript build checks                     |
| Deployment   | `output: "export"` static site on Vercel (or any static host)           |

## Architecture

The most important design choice is separation of authority.

- `src/lib/engine/` decides recommendations. It is pure, deterministic, and framework-free.
- `src/lib/game/` turns engine output into cards, brackets, rewards, duels, and match highlights.
- `src/lib/presentation/` turns trusted events into captions and optional voice. It cannot change outcomes.
- `src/lib/api/` contains service logic. In this static edition `src/lib/local/api.ts` serves every `/api/*` call from inside the browser, and `src/lib/local/store.ts` persists to IndexedDB.
- `src/lib/stay22/` owns inventory fetching, mock data, normalization, and dedupe.

That split keeps the fun parts honest. The game can make the journey dramatic, but the recommendation remains explainable and testable.

## Project Structure

```text
src/
  app/
    coins/               Coin shop, sandbox checkout, and checkout success
    collection/          Owned hotel cards
    dashboard/           Account summary and quick trip pack
    duel/                Live 1v1 squad duels (room at /duel/room?id=…)
    pack/                Pack reveal experience (/pack?id=…)
    packs/               Trip and global pack builder
    play/                Cup mode selection and card entry
    settings/            Personal settings and account reset
    tournament/          Broadcast, champion, and results views (/tournament?id=…)
  components/            Shared UI, cards, chrome, auth, commentary controls
  lib/
    api/                 Application services (run in the browser)
    local/               IndexedDB store, models, and the in-browser /api router
    data/                Country, flag, and city helpers
    engine/              Deterministic recommendation engine
    game/                Card stats, brackets, match sim, rewards, duels
    presentation/        Commentary events, captions, audio cache
    stay22/              Stay22 client, mock data, normalization, dedupe
documentation/           Architecture, auth, Stripe, ElevenLabs, onboarding, algorithm notes
scripts/
  e2e.mjs                Browser demo smoke test
  serve-static.mjs       Local static server for out/ (npm run preview)
  flatten-segment-prefetch.mjs  Post-export fix so route prefetches resolve on static hosts
```

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:3000 and sign in with any name. No database, API keys, or `.env` are needed.

To test the production static build locally:

```bash
npm run build     # writes the static site to ./out
npm run preview   # serves ./out on http://localhost:3000
```

## Deploy to Vercel (static)

1. Import the GitHub repo at **vercel.com/new**. Keep the **Next.js** preset and the default build command (`npm run build`).
2. Optionally add the `NEXT_PUBLIC_STRIPE_*` variables below.
3. Click **Deploy**. Vercel serves the exported `out/` folder; no serverless functions or database are created.

## Environment Variables

All are optional and public (`NEXT_PUBLIC_*` values are baked into the static bundle — never put secrets here).

| Variable                                 | Purpose                                                                 |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| `NEXT_PUBLIC_STRIPE_LINK_STARTER`        | Stripe Payment Link (test mode) for the 100-coin tier                   |
| `NEXT_PUBLIC_STRIPE_LINK_PACK_NIGHT`     | Stripe Payment Link (test mode) for the 1,000-coin tier                 |
| `NEXT_PUBLIC_STRIPE_LINK_CHAMPION_VAULT` | Stripe Payment Link (test mode) for the 5,100-coin tier                 |
| `NEXT_PUBLIC_STRIPE_CURRENCY`            | Currency shown in the sandbox checkout (default `cad`)                  |
| `NEXT_PUBLIC_PRESENTATION_*_MUSIC_URL`   | Optional intro/final/victory music files                                |

Without Payment Links, **Buy Coins** uses the built-in sandbox checkout. See `documentation/STRIPE.md`.

## Scripts

| Command                | Description                                              |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Start the Next.js development server                     |
| `npm run build`        | Build the static site into `out/`                        |
| `npm run preview`      | Serve `out/` locally (clean URLs, like Vercel)           |
| `npm run lint`         | Run ESLint                                               |
| `npm run test`         | Run the Vitest suite                                     |
| `node scripts/e2e.mjs` | Run the browser demo smoke test against a running site   |

## Demo Flow

1. Sign in with any name.
2. Create a Trip Pack for a city such as Toronto.
3. Open the pack and reveal five hotel cards.
4. Pick a card for Trip Cup.
5. Answer the adaptive travel questions.
6. Watch the tournament broadcast.
7. Review the champion, evidence, bracket, and booking link.
8. Visit the dashboard and collection to see saved progress.

For the Stripe sandbox demo, open **Buy Coins**, choose a tier, and pay with test card `4242 4242 4242 4242`, any future expiry, and any CVC (`4000 0000 0000 0002` shows a decline).

For a live duel, open a second tab, sign in there with another name, and start a Duel from both tabs.

## Testing

Current automated coverage:

- Vitest: 82 tests across 12 files.
- Engine tests for determinism, shrinkage, Haversine distance, ranking, questionnaire behavior, and champion invariants.
- Game tests for cards, rarity, rewards, bracket behavior, and match simulation.
- Presentation tests for safe commentary and match playback.
- Playwright smoke script for the main browser demo path.

Recommended handoff check:

```bash
npm run lint
npm run test
npm run build
```

For the browser path:

```bash
npm run build
npm run preview
node scripts/e2e.mjs
```

## Contributors

- Raihan C
- Alberto Montero
- Dana Yuan
- Patrick Lee
