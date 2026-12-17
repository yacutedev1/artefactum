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
  continentHint: string;
  centuryHint: string;
  materialHint: string;
  /** @deprecated use continentHint */
  regionHint: string;
  /** @deprecated use centuryHint */
  eraHint: string;
};

export type ArtifactRound = ArtifactPublic & {
  token: string;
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
  continentHint: string;
  centuryHint: string;
  materialHint: string;
  regionHint: string;
  eraHint: string;
};

export type GuessPayload = {
  token: string;
  lat: number;
  lng: number;
  year: number;
  hintsUsed: HintId[];
};

export type HintId =
  | "continent"
  | "century"
  | "material"
  | "region"
  | "era";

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
  streakCurrent?: number;
  streakBest?: number;
  seasonScore?: number;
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
  photoOnly: boolean;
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
  duelId?: string | null;
  duelPlayer?: number | null;
  isDaily?: boolean;
};

export type ScoreRoundResponse = ScoreResult & {
  game: PublicGameStat;
  finished: boolean;
  round: PublicRoundStat;
  rounds?: PublicRoundStat[];
  achievementsUnlocked?: AchievementPublic[];
  streak?: { current: number; best: number };
};

export type AchievementPublic = {
  id: string;
  titleEn: string;
  titleRu: string;
  blurbEn: string;
  blurbRu: string;
  unlockedAt: string | null;
  progress?: number;
  target?: number;
};

export type DailyLeaderboardEntry = {
  rank: number;
  displayName: string;
  totalScore: number;
  distanceKm: number;
  yearDelta: number;
  userId?: string | null;
};

export type DuelCompareRound = {
  roundNumber: number;
  you: number | null;
  opponent: number | null;
  artifactTitle: string | null;
};

export type DuelStatus = {
  code: string;
  rounds: number;
  mode: PublicGameMode;
  youPlayer: number | null;
  players: Array<{
    player: number;
    displayName: string;
    totalScore: number;
    roundCount: number;
    finished: boolean;
    gameId: string;
  }>;
  compare: DuelCompareRound[];
};
