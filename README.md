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

API routes (`/api/artifact`, `/api/score`, `/api/image`, `/api/catalog`) need a **server** (Cursor / OpenNext on Cloudflare Workers / Vercel). No museum API keys required.

## Live

- Cursor (public): https://artefactum.apps.grok.bot

## Hosting notes

### Do not use Cloudflare “Upload and deploy” (drag-drop)

That UI only ships static files. Artefactum’s game calls `/api/*` on every round; a static zip has no server, so fetch / score / image proxy break.

### Cloudflare (Workers + OpenNext) — preferred CF path

Repo is prepared with `@opennextjs/cloudflare` + `wrangler.jsonc`.

**Option A — CLI (needs your Cloudflare login/token):**

```bash
npm install
npx wrangler login          # or set CLOUDFLARE_API_TOKEN
npm run cf:deploy
```

**Option B — Dashboard Connect to Git:**

1. Mirror this Origin repo to GitHub/GitLab (Cloudflare’s Git connector does not talk to Origin directly).
2. Cloudflare Dashboard → **Workers & Pages** → **Create** → connect the Git repo.
3. Build command: `npm run cf:build`
4. Deploy/output: OpenNext Worker (not a static asset folder / not drag-drop Upload).
5. Enable **nodejs_compat** (already set in `wrangler.jsonc`).

No Cloudflare URL is invented here until a successful deploy.

## Develop

```bash
npm install
npm run dev
```
