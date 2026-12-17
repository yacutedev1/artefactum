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

## Develop

```bash
npm install
npm run dev
```
