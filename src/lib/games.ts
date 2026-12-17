import { randomUUID } from "node:crypto";
import { sql } from "./db";
import { HISTORY_LIMIT, LEADERBOARD_LIMIT } from "./game-config";
import {
  CLASSIC_MODE,
  modeKey,
  normalizeMode,
  parseModeJson,
  type GameMode,
} from "./game-modes";

export type GameRow = {
  id: string;
  user_id: string | null;
  status: string;
  round_count: number;
  total_score: number;
  avg_geo: number | null;
  avg_time: number | null;
  best_round_score: number | null;
  worst_round_score: number | null;
  started_at: string | Date;
  finished_at: string | Date | null;
  mode_json?: string | null;
  mode_key?: string | null;
  duel_id?: string | null;
  duel_player?: number | null;
  is_daily?: number | boolean | null;
};

export type RoundInput = {
  artifactTitle: string | null;
  artifactSource: string | null;
  geoScore: number;
  timeScore: number;
  hintPenalty: number;
  totalScore: number;
  distanceKm: number;
  yearDelta: number;
  guessLat: number;
  guessLng: number;
  guessYear: number;
  answerLat: number;
  answerLng: number;
  answerYear: number;
  answerPlaceLabel: string | null;
  answerYearLabel: string | null;
};

export type PublicGame = {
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
  mode: GameMode;
  modeKey: string;
  duelId: string | null;
  duelPlayer: number | null;
  isDaily: boolean;
};

export type PublicRound = {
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

type RoundRow = {
  round_number: number;
  artifact_title: string | null;
  artifact_source: string | null;
  geo_score: number;
  time_score: number;
  hint_penalty: number;
  total_score: number;
  distance_km: number;
  year_delta: number;
  guess_lat: number | null;
  guess_lng: number | null;
  guess_year: number | null;
  answer_lat: number | null;
  answer_lng: number | null;
  answer_year: number | null;
  answer_place_label: string | null;
  answer_year_label: string | null;
};

function iso(v: string | Date | null | undefined): string | null {
  if (!v) return null;
  return v instanceof Date ? v.toISOString() : String(v);
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function numOrNull(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function normalizeGameRow(row: GameRow): GameRow {
  return {
    ...row,
    round_count: num(row.round_count),
    total_score: num(row.total_score),
    avg_geo: row.avg_geo == null ? null : num(row.avg_geo),
    avg_time: row.avg_time == null ? null : num(row.avg_time),
    best_round_score:
      row.best_round_score == null ? null : num(row.best_round_score),
    worst_round_score:
      row.worst_round_score == null ? null : num(row.worst_round_score),
  };
}

function toPublicRound(r: RoundRow): PublicRound {
  return {
    roundNumber: num(r.round_number),
    artifactTitle: r.artifact_title,
    artifactSource: r.artifact_source,
    geoScore: num(r.geo_score),
    timeScore: num(r.time_score),
    hintPenalty: num(r.hint_penalty),
    totalScore: num(r.total_score),
    distanceKm: num(r.distance_km),
    yearDelta: num(r.year_delta),
    guessLat: numOrNull(r.guess_lat),
    guessLng: numOrNull(r.guess_lng),
    guessYear: numOrNull(r.guess_year),
    answerLat: numOrNull(r.answer_lat),
    answerLng: numOrNull(r.answer_lng),
    answerYear: numOrNull(r.answer_year),
    answerPlaceLabel: r.answer_place_label,
    answerYearLabel: r.answer_year_label,
  };
}

function roundFromInput(roundNumber: number, input: RoundInput): PublicRound {
  return {
    roundNumber,
    artifactTitle: input.artifactTitle,
    artifactSource: input.artifactSource,
    geoScore: input.geoScore,
    timeScore: input.timeScore,
    hintPenalty: input.hintPenalty,
    totalScore: input.totalScore,
    distanceKm: input.distanceKm,
    yearDelta: input.yearDelta,
    guessLat: input.guessLat,
    guessLng: input.guessLng,
    guessYear: input.guessYear,
    answerLat: input.answerLat,
    answerLng: input.answerLng,
    answerYear: input.answerYear,
    answerPlaceLabel: input.answerPlaceLabel,
    answerYearLabel: input.answerYearLabel,
  };
}

export function gameModeOf(row: GameRow): GameMode {
  return parseModeJson(row.mode_json);
}

export function toPublicGame(row: GameRow): PublicGame {
  const g = normalizeGameRow(row);
  const mode = gameModeOf(g);
  return {
    id: g.id,
    status: g.status,
    roundCount: g.round_count,
    roundsPerGame: mode.rounds,
    totalScore: g.total_score,
    avgGeo: g.avg_geo,
    avgTime: g.avg_time,
    bestRoundScore: g.best_round_score,
    worstRoundScore: g.worst_round_score,
    startedAt: iso(g.started_at)!,
    finishedAt: iso(g.finished_at),
    mode,
    modeKey: g.mode_key || modeKey(mode),
    duelId: g.duel_id ?? null,
    duelPlayer: g.duel_player == null ? null : num(g.duel_player),
    isDaily: Boolean(g.is_daily),
  };
}

function publicLabel(displayName: string | null, email: string): string {
  const name = displayName?.trim();
  if (name) return name.slice(0, 48);
  const local = email.split("@")[0] || "player";
  return local.slice(0, 32);
}

export async function startGame(
  userId: string | null,
  modeInput?: unknown,
): Promise<GameRow> {
  const id = randomUUID();
  const mode = normalizeMode(modeInput ?? CLASSIC_MODE);
  const key = modeKey(mode);
  const modeJson = JSON.stringify(mode);
  await sql(
    `insert into games (id, user_id, status, round_count, total_score, mode_json, mode_key)
     values ($1, $2, 'active', 0, 0, $3, $4)`,
    [id, userId, modeJson, key],
  );
  const rows = await sql<GameRow>(`select * from games where id = $1`, [id]);
  return normalizeGameRow(rows[0]!);
}

export async function getGameForUser(
  gameId: string,
  userId: string | null,
): Promise<GameRow | null> {
  if (userId) {
    const owned = await sql<GameRow>(
      `select * from games where id = $1 and user_id = $2 limit 1`,
      [gameId, userId],
    );
    if (owned[0]) return normalizeGameRow(owned[0]);
    // Claim a guest game if the player signs in mid-run.
    // Placeholders in appearance order ($1 id, $2 user) for D1 safety.
    const guest = await sql<GameRow>(
      `select * from games where id = $1 and user_id is null limit 1`,
      [gameId],
    );
    if (guest[0]) {
      await sql(
        `update games set user_id = $1 where id = $2 and user_id is null`,
        [userId, gameId],
      );
      const claimed = await sql<GameRow>(
        `select * from games where id = $1 limit 1`,
        [gameId],
      );
      return claimed[0] ? normalizeGameRow(claimed[0]) : null;
    }
    return null;
  }
  const rows = await sql<GameRow>(
    `select * from games where id = $1 and user_id is null limit 1`,
    [gameId],
  );
  return rows[0] ? normalizeGameRow(rows[0]) : null;
}

export async function getOwnedFinishedGame(
  gameId: string,
  userId: string,
): Promise<GameRow | null> {
  const rows = await sql<GameRow>(
    `select * from games
     where id = $1 and user_id = $2 and status = 'finished'
     limit 1`,
    [gameId, userId],
  );
  return rows[0] ? normalizeGameRow(rows[0]) : null;
}

export async function recordRound(
  game: GameRow,
  input: RoundInput,
): Promise<{ game: GameRow; finished: boolean; round: PublicRound }> {
  if (game.status !== "active") {
    throw new Error("Game already finished");
  }

  // Authoritative next round from DB (not stale in-memory round_count).
  const maxRows = await sql<{ m: number | string | null }>(
    `select coalesce(max(round_number), 0) as m from rounds where game_id = $1`,
    [game.id],
  );
  const roundsTarget = gameModeOf(game).rounds;
  const already = num(maxRows[0]?.m);
  if (already >= roundsTarget) {
    throw new Error("Game already has max rounds");
  }
  const roundNumber = already + 1;
  const roundId = randomUUID();

  await sql(
    `insert into rounds (
      id, game_id, round_number, artifact_title, artifact_source,
      geo_score, time_score, hint_penalty, total_score,
      distance_km, year_delta, guess_lat, guess_lng, guess_year,
      answer_lat, answer_lng, answer_year, answer_place_label, answer_year_label
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
    [
      roundId,
      game.id,
      roundNumber,
      input.artifactTitle,
      input.artifactSource,
      input.geoScore,
      input.timeScore,
      input.hintPenalty,
      input.totalScore,
      input.distanceKm,
      input.yearDelta,
      input.guessLat,
      input.guessLng,
      input.guessYear,
      input.answerLat,
      input.answerLng,
      input.answerYear,
      input.answerPlaceLabel,
      input.answerYearLabel,
    ],
  );

  const finished = roundNumber >= roundsTarget;
  if (finished) {
    const stats = await sql<{
      total_score: number;
      avg_geo: number;
      avg_time: number;
      best_round_score: number;
      worst_round_score: number;
    }>(
      `select
         cast(coalesce(sum(total_score), 0) as integer) as total_score,
         avg(geo_score) as avg_geo,
         avg(time_score) as avg_time,
         cast(max(total_score) as integer) as best_round_score,
         cast(min(total_score) as integer) as worst_round_score
       from rounds where game_id = $1`,
      [game.id],
    );
    const s = stats[0]!;
    // Appearance-order placeholders: $1..$8 match bind array order.
    await sql(
      `update games set
         round_count = $1,
         total_score = $2,
         avg_geo = $3,
         avg_time = $4,
         best_round_score = $5,
         worst_round_score = $6,
         status = 'finished',
         finished_at = $7
       where id = $8`,
      [
        roundNumber,
        num(s.total_score),
        s.avg_geo,
        s.avg_time,
        num(s.best_round_score),
        num(s.worst_round_score),
        new Date().toISOString(),
        game.id,
      ],
    );
  } else {
    await sql(
      `update games set
         round_count = $1,
         total_score = total_score + $2
       where id = $3`,
      [roundNumber, input.totalScore, game.id],
    );
  }

  const updated = (await sql<GameRow>(`select * from games where id = $1`, [
    game.id,
  ]))[0]!;

  return {
    game: normalizeGameRow(updated),
    finished,
    round: roundFromInput(roundNumber, input),
  };
}

export async function listRounds(gameId: string): Promise<PublicRound[]> {
  const rows = await sql<RoundRow>(
    `select round_number, artifact_title, artifact_source,
            geo_score, time_score, hint_penalty, total_score,
            distance_km, year_delta,
            guess_lat, guess_lng, guess_year,
            answer_lat, answer_lng, answer_year,
            answer_place_label, answer_year_label
     from rounds where game_id = $1
     order by round_number asc`,
    [gameId],
  );
  return rows.map(toPublicRound);
}

export async function listUserGames(userId: string): Promise<PublicGame[]> {
  const rows = await sql<GameRow>(
    `select * from games
     where user_id = $1 and status = 'finished'
     order by (finished_at is null) asc, finished_at desc, started_at desc
     limit $2`,
    [userId, HISTORY_LIMIT],
  );
  return rows.map(toPublicGame);
}

export async function listLeaderboard(
  filterModeKey?: string | null,
): Promise<LeaderboardEntry[]> {
  const rows = filterModeKey
    ? await sql<{
        user_id: string;
        display_name: string | null;
        email: string;
        games: number | string;
        total_score: number | string;
        avg_score: number | string;
      }>(
        `select
           u.id as user_id,
           u.display_name,
           u.email,
           count(*) as games,
           cast(coalesce(sum(g.total_score), 0) as integer) as total_score,
           avg(g.total_score) as avg_score
         from games g
         inner join users u on u.id = g.user_id
         where g.status = 'finished' and g.user_id is not null and g.mode_key = $1
         group by u.id, u.display_name, u.email
         order by total_score desc, avg_score desc
         limit $2`,
        [filterModeKey, LEADERBOARD_LIMIT],
      )
    : await sql<{
        user_id: string;
        display_name: string | null;
        email: string;
        games: number | string;
        total_score: number | string;
        avg_score: number | string;
      }>(
        `select
           u.id as user_id,
           u.display_name,
           u.email,
           count(*) as games,
           cast(coalesce(sum(g.total_score), 0) as integer) as total_score,
           avg(g.total_score) as avg_score
         from games g
         inner join users u on u.id = g.user_id
         where g.status = 'finished' and g.user_id is not null
         group by u.id, u.display_name, u.email
         order by total_score desc, avg_score desc
         limit $1`,
        [LEADERBOARD_LIMIT],
      );

  return rows.map((r, i) => ({
    rank: i + 1,
    userId: r.user_id,
    displayName: publicLabel(r.display_name, r.email),
    games: num(r.games),
    totalScore: num(r.total_score),
    avgScore: Math.round(num(r.avg_score)),
  }));
}

/** Monthly or season window leaderboard (accounts only). */
export async function listSeasonLeaderboard(input: {
  startIso: string;
  endIso: string;
}): Promise<LeaderboardEntry[]> {
  const rows = await sql<{
    user_id: string;
    display_name: string | null;
    email: string;
    games: number | string;
    total_score: number | string;
    avg_score: number | string;
  }>(
    `select
       u.id as user_id,
       u.display_name,
       u.email,
       count(*) as games,
       cast(coalesce(sum(g.total_score), 0) as integer) as total_score,
       avg(g.total_score) as avg_score
     from games g
     inner join users u on u.id = g.user_id
     where g.status = 'finished'
       and g.user_id is not null
       and g.finished_at >= $1
       and g.finished_at < $2
       and g.duel_id is null
     group by u.id, u.display_name, u.email
     order by total_score desc, avg_score desc
     limit $3`,
    [input.startIso, input.endIso, LEADERBOARD_LIMIT],
  );

  return rows.map((r, i) => ({
    rank: i + 1,
    userId: r.user_id,
    displayName: publicLabel(r.display_name, r.email),
    games: num(r.games),
    totalScore: num(r.total_score),
    avgScore: Math.round(num(r.avg_score)),
  }));
}

export async function countFinishedGames(userId: string): Promise<number> {
  const rows = await sql<{ n: number | string }>(
    `select count(*) as n from games where user_id = $1 and status = 'finished'`,
    [userId],
  );
  return num(rows[0]?.n);
}

export async function touchStreak(
  userId: string,
  dayKey: string,
): Promise<{ current: number; best: number }> {
  const rows = await sql<{
    streak_current: number | string;
    streak_best: number | string;
    streak_last_day: string | null;
  }>(
    `select streak_current, streak_best, streak_last_day from users where id = $1`,
    [userId],
  );
  const u = rows[0];
  if (!u) return { current: 0, best: 0 };

  let current = num(u.streak_current);
  let best = num(u.streak_best);
  const last = u.streak_last_day;

  if (last === dayKey) {
    return { current, best };
  }

  const { prevUtcDayKey } = await import("./utc-day");
  if (last && last === prevUtcDayKey(dayKey)) {
    current += 1;
  } else {
    current = 1;
  }
  best = Math.max(best, current);

  await sql(
    `update users set streak_current = $1, streak_best = $2, streak_last_day = $3 where id = $4`,
    [current, best, dayKey, userId],
  );
  return { current, best };
}

export async function addSeasonScore(userId: string, delta: number): Promise<void> {
  await sql(
    `update users set season_score = coalesce(season_score, 0) + $1 where id = $2`,
    [delta, userId],
  );
}
