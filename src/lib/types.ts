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

export type AuthUser = {
  id: string;
  email: string;
  displayName: string | null;
};

export type PublicRoundStat = {
  roundNumber: number;
  artifactTitle: string | null;
  artifactSource: string | null;
  geoScore: number;
  timeScore: number;
  hintPenalty: number;
  totalScore: number;
  distanceKm: number;
  yearDelta: number;
  guessLat: number | null;
  guessLng: number | null;
  guessYear: number | null;
  answerLat: number | null;
  answerLng: number | null;
  answerYear: number | null;
  answerPlaceLabel: string | null;
  answerYearLabel: string | null;
};

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  displayName: string;
  games: number;
  totalScore: number;
  avgScore: number;
};

export type PublicGameMode = {
  museum: "both" | "met" | "cleveland";
  region:
    | "any"
    | "asia"
    | "europe"
    | "africa"
    | "americas"
    | "west-asia"
    | "oceania";
  culture:
    | "any"
    | "egypt"
    | "china"
    | "japan"
    | "greece"
    | "rome"
    | "india"
    | "mesoamerica"
    | "andes"
    | "persia"
    | "africa";
  scoring: "both" | "place" | "time";
  era: "any" | "ancient" | "medieval" | "modern";
  objectType:
    | "any"
    | "ceramics"
    | "painting"
    | "sculpture"
    | "textile"
    | "metalwork";
  rounds: 5 | 10;
};

export type PublicGameStat = {
  id: string;
  status: string;
  roundCount: number;
  roundsPerGame: number;
  totalScore: number;
  avgGeo: number | null;
  avgTime: number | null;
  bestRoundScore: number | null;
  worstRoundScore: number | null;
  startedAt: string;
  finishedAt: string | null;
  mode?: PublicGameMode;
  modeKey?: string;
};

export type ScoreRoundResponse = ScoreResult & {
  game: PublicGameStat;
  finished: boolean;
  round: PublicRoundStat;
  rounds?: PublicRoundStat[];
};
