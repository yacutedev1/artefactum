export type MuseumSource = "met" | "cleveland";

export type ArtifactPublic = {
  roundId: string;
  source: MuseumSource;
  title: string;
  medium: string | null;
  /** Proxied image URLs (primary first). */
  imageUrls: string[];
  museumName: string;
  /** Soft hints (shown only after the player spends points). */
  regionHint: string;
  eraHint: string;
};

export type ArtifactAnswer = {
  lat: number;
  lng: number;
  year: number;
  yearLabel: string;
  placeLabel: string;
  description: string | null;
  museumUrl: string;
  culture: string | null;
  regionHint: string;
  eraHint: string;
};

export type ArtifactRound = ArtifactPublic & {
  token: string;
};

export type GuessPayload = {
  token: string;
  lat: number;
  lng: number;
  year: number;
  hintsUsed: HintId[];
};

export type HintId = "region" | "era";

export type ScoreResult = {
  geoScore: number;
  timeScore: number;
  hintPenalty: number;
  total: number;
  distanceKm: number;
  yearDelta: number;
  answer: ArtifactAnswer;
};

export type CatalogStats = {
  met: number;
  cleveland: number;
  total: number;
  unlimited: true;
};
