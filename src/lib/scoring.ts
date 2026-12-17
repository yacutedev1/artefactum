import type { HintId, ScoreResult } from "./types";
import { eraHintFromYear } from "./places";

const GEO_MAX = 5000;
const TIME_MAX = 5000;
const HINT_COST: Record<HintId, number> = {
  region: 400,
  era: 400,
};

/** Earth distance in km (haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Exponential decay: full score at 0 km, ~0 near antipode (~20000 km). */
export function geoScore(distance: number): number {
  const halfLifeKm = 1500;
  return Math.round(GEO_MAX * Math.exp((-Math.LN2 * distance) / halfLifeKm));
}

/** Exponential decay on absolute year difference. */
export function timeScore(yearDelta: number): number {
  const halfLifeYears = 400;
  return Math.round(TIME_MAX * Math.exp((-Math.LN2 * Math.abs(yearDelta)) / halfLifeYears));
}

export function hintPenalty(hints: HintId[]): number {
  const unique = [...new Set(hints)];
  return unique.reduce((sum, h) => sum + (HINT_COST[h] ?? 0), 0);
}

export function scoreGuess(input: {
  guessLat: number;
  guessLng: number;
  guessYear: number;
  answerLat: number;
  answerLng: number;
  answerYear: number;
  hintsUsed: HintId[];
  scoring?: "both" | "place" | "time";
}): Omit<ScoreResult, "answer"> {
  const scoring = input.scoring ?? "both";
  const distance = distanceKm(
    { lat: input.guessLat, lng: input.guessLng },
    { lat: input.answerLat, lng: input.answerLng },
  );
  const yearDelta = Math.abs(input.guessYear - input.answerYear);
  const g = scoring === "time" ? 0 : geoScore(distance);
  const t = scoring === "place" ? 0 : timeScore(yearDelta);
  const penalty = hintPenalty(input.hintsUsed);
  return {
    geoScore: g,
    timeScore: t,
    hintPenalty: penalty,
    total: Math.max(0, g + t - penalty),
    distanceKm: Math.round(distance),
    yearDelta,
  };
}

export { HINT_COST, eraHintFromYear };
