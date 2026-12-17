# Artefactum

Personal unlimited museum-artifact guessing game (Anthropeum-style).

Guess **where** and **when** an object was made using a world map pin and a year timeline. Unlimited free-play rounds; no global leaderboard.

## Data

- [The Met Collection API](https://metmuseum.github.io/) (public domain + images)
- [Cleveland Museum of Art Open Access API](https://openaccess-api.clevelandart.org/)

Server routes proxy fetches and images. Objects are filtered for usable images plus resolvable place/time metadata.

## Scoring

- Geographic score from haversine distance (max 5000, half-life ~1500 km)
- Temporal score from absolute year delta (max 5000, half-life ~400 years)
- Optional region / era hints cost 400 points each
- Session score accumulates locally in the browser

## Stack

Next.js (App Router) + React + Leaflet. UI: Russian / English.

API routes (`/api/artifact`, `/api/score`, `/api/image`, `/api/catalog`, `/api/auth/*`, `/api/games/*`) need a **server** (Cursor / OpenNext on Cloudflare Workers / Vercel). No museum API keys required.

### Accounts & games

- Email/password accounts (password hashes stored server-side with scrypt; httpOnly session cookies).
- Each game is **10 rounds**, then an end-of-game stats screen.
- Signed-in players persist games/rounds in Postgres (`cursor-app.json` + `migrations/`). Guests can play; progress stays in the browser as a fallback.
- Local/dev uses PGlite (`.pglite/`). Published Cursor Apps get `DATABASE_URL` automatically.

Scripts:

| Script | Purpose |
| --- | --- |
| `npm run build` | Plain Next.js build (Cursor / local). **Not** for Cloudflare Workers. |
| `npm run cf:build` | OpenNext Cloudflare Worker bundle (`.open-next/`). **Use this on CF.** |
| `npm run cf:deploy` | OpenNext build + deploy via Wrangler (CLI). |

## Live

- Cursor (public): https://artefactum.apps.grok.bot

## Hosting notes

### Do not use Cloudflare “Upload and deploy” (drag-drop)

That UI only ships static files. Artefactum’s game calls `/api/*` on every round; a static zip has no server, so fetch / score / image proxy break.

### Cloudflare Workers + OpenNext (Git)

Repo includes `@opennextjs/cloudflare`, `wrangler.jsonc`, and `open-next.config.ts`.

**Workers Builds does not read the build command from `wrangler.jsonc`.** Set it in the dashboard (Settings → Builds). Autofill often picks `npm run build` — that is **wrong** for this app.

#### Exact Cloudflare dashboard fields

Workers & Pages → your Worker → **Settings** → **Build** (or during Connect to Git):

| Field | Value |
| --- | --- |
| Git repository | `yacutedev1/artefactum` (or your mirror) |
| Production branch | `main` |
| Root directory | `/` (leave empty / project root) |
| **Build command** | **`npm run cf:build`** |
| **Deploy command** | **`npx wrangler deploy`** |
| Preview command | `npx wrangler versions upload` (or leave default if CF suggests OpenNext-compatible) |
| Compatibility flags | `nodejs_compat` (also in `wrangler.jsonc`) |

Do **not** use Build command `npm run build` — that only runs Next and does not produce `.open-next/worker.js`.

After changing Build settings, save and **Retry** the failed build (or push a new commit).

#### CLI (optional)

```bash
npm install
npx wrangler login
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
