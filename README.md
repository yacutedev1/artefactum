# Artefactum

Personal museum-artifact guessing game (Anthropeum-style).

Guess **where** and **when** an object was made using a world map pin and a year timeline. Each game is 10 rounds; signed-in players get history, an end-of-game map, and a public leaderboard.

## Data

- [The Met Collection API](https://metmuseum.github.io/) (public domain + images)
- [Cleveland Museum of Art Open Access API](https://openaccess-api.clevelandart.org/)

Server routes proxy fetches and images. Objects are filtered for usable images plus resolvable place/time metadata.

## Scoring

- Geographic score from haversine distance (max 5000, half-life ~1500 km)
- Temporal score from absolute year delta (max 5000, half-life ~400 years)
- Optional hints: **continent** (−350), **century** (−450), **material** (−300)
- Session score accumulates in the browser (guests) or on the account (signed-in)
- Extra modes: photo-only, duel (`/?duel=CODE`), daily artifact (UTC day), streaks + season board

## Stack

Next.js (App Router) + React + Leaflet. UI: Russian / English.

API routes (`/api/artifact`, `/api/score`, `/api/image`, `/api/catalog`, `/api/auth/*`, `/api/games/*`) need a **server** (Cursor / OpenNext on Cloudflare Workers / Vercel). No museum API keys required.

### Accounts & games

- Email/password accounts (password hashes stored server-side with scrypt; httpOnly session cookies).
- Each game is **10 rounds**, then an end-of-game stats screen with a **Leaflet map** (guess vs answer pins + line, round switcher, years).
- Signed-in players: **личный кабинет** with detailed history (open any finished game’s map).
- Home screen: **top players** leaderboard (total score / games / average from finished games).
- Signed-in players persist games/rounds:
  - **Cursor Apps:** Postgres (`cursor-app.json` + top-level `migrations/`; `DATABASE_URL` from the platform).
  - **Cloudflare Workers:** **D1** (`wrangler.jsonc` binding `DB` + `migrations/d1/`).
- Guests can play; progress stays in the browser as a fallback.
- Local/dev uses PGlite (`.pglite/`).
- Round rows store guess + **answer** lat/lng/year so maps work in results and history (`migrations/002_round_answers.sql` / `migrations/d1/0002_round_answers.sql`).
- **Game modes** on the home screen (museum / region / culture / era / object type / place-only·time-only / express 5). Persisted on `games.mode_json` + `mode_key` (`migrations/003_game_modes.sql` / `migrations/d1/0003_game_modes.sql`). Leaderboard can filter by current mode.

Scripts:

| Script | Purpose |
| --- | --- |
| `npm run build` | Plain Next.js build (Cursor / local). **Not** for Cloudflare Workers. |
| `npm run cf:build` | OpenNext Cloudflare Worker bundle (`.open-next/`). **Use this on CF.** |
| `npm run cf:deploy` | OpenNext build + deploy via Wrangler (CLI). |

## Live

- Cursor (public): https://artefactum.apps.grok.bot
- Cloudflare Worker (use this): https://artefactum.yyygggaaarrr.workers.dev  
  Do **not** use `https://artefactums.yyygggaaarrr.workers.dev` (old worker name with trailing **s**). Prefer deleting or disabling that Worker in the dashboard so only `artefactum` stays.

## Hosting notes

### Do not use Cloudflare “Upload and deploy” (drag-drop)

That UI only ships static files. Artefactum’s game calls `/api/*` on every round; a static zip has no server, so fetch / score / image proxy break.

### Cloudflare Workers + OpenNext (Git)

Repo includes `@opennextjs/cloudflare`, `wrangler.jsonc`, and `open-next.config.ts`.

**Workers Builds does not read the build command from `wrangler.jsonc`.** Prefer setting the dashboard explicitly. Autofill often picks `npm run build`.

This repo makes that safe: `npm run build` (`scripts/build.mjs`) prefers OpenNext on Cloudflare/CI (not only `WORKERS_CI`), and stays `next build` + migrate for Cursor Apps (`CURSOR_APP_ID`) and local TTY. OpenNext re-entry uses `OPEN_NEXT_BUILD=1` so there is no recursion.

#### Exact Cloudflare dashboard fields

Workers & Pages → your Worker → **Settings** → **Build** (or during Connect to Git):

| Field | Value |
| --- | --- |
| Git repository | `yacutedev1/artefactum` (or your mirror) |
| Production branch | `main` |
| Root directory | `/` (leave empty / project root) |
| **Build command** | **`npm run cf:build`** (or `npm run build` — both OpenNext on Workers CI) |
| **Deploy command** | **`npx wrangler deploy`** |
| Preview command | `npx wrangler versions upload` (or leave default if CF suggests OpenNext-compatible) |
| Compatibility flags | `nodejs_compat` (also in `wrangler.jsonc`) |

Do **not** use Build command `npm run build` — that only runs Next and does not produce `.open-next/worker.js`.

After changing Build settings, save and **Retry** the failed build (or push a new commit).

#### Cloudflare D1 (required for auth/accounts on Workers)

Auth/register/login need a database. Workers do **not** get Cursor’s `DATABASE_URL`. Use D1:

**One-time (Eva / account owner), from the repo root after `npx wrangler login`:**

```bash
# D1 already created: artefactum-db
# database_id a42bceff-03c3-46b5-bfd5-b5110119ca38 (in wrangler.jsonc, binding DB)

# 1) Apply schema to the remote D1 (one-time / after new migrations)
#    0002_round_answers.sql — answer lat/lng/year for results map
#    0003_game_modes.sql — mode_json + mode_key on games
npx wrangler d1 migrations apply artefactum-db --remote
# fallback:
# npx wrangler d1 execute artefactum-db --remote --file=migrations/d1/0003_game_modes.sql

# 2) Redeploy the Worker so the binding + new UI are live
npm run cf:deploy
# or: dashboard Retry build (Build = npm run cf:build, Deploy = npx wrangler deploy)

# 3) Smoke
curl -s https://artefactum.yyygggaaarrr.workers.dev/api/version
# expect: "api":"2026-12-17-game-modes"
```

After that, `POST /api/auth/register` and `/api/auth/login` use D1. Cursor Apps keep using Postgres unchanged.

#### CLI (optional)

```bash
npm install
npx wrangler login
# (D1 steps above, then)
npm run cf:deploy
```

No Cloudflare URL is invented here until a successful deploy.

### Syncing GitHub after Origin updates

Cloud agent pushes to Origin (`cursor/artefactum-game-64cc`). If you deploy from GitHub `yacutedev1/artefactum`, pull/push that branch onto GitHub `main` yourself (or re-upload the zip).

## Develop

```bash
npm install
npm run dev
```
