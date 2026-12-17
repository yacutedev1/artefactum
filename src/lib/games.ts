import { randomUUID } from "node:crypto";
import { sql } from "./db";
import { HISTORY_LIMIT, ROUNDS_PER_GAME } from "./game-config";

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
};

function iso(v: string | Date | null | undefined): string | null {
  if (!v) return null;
  return v instanceof Date ? v.toISOString() : String(v);
}

export function toPublicGame(row: GameRow): PublicGame {
  return {
    id: row.id,
    status: row.status,
    roundCount: row.round_count,
    roundsPerGame: ROUNDS_PER_GAME,
    totalScore: row.total_score,
    avgGeo: row.avg_geo,
    avgTime: row.avg_time,
    bestRoundScore: row.best_round_score,
    worstRoundScore: row.worst_round_score,
    startedAt: iso(row.started_at)!,
    finishedAt: iso(row.finished_at),
  };
}

export async function startGame(userId: string | null): Promise<GameRow> {
  const id = randomUUID();
  await sql(
    `insert into games (id, user_id, status, round_count, total_score)
     values ($1, $2, 'active', 0, 0)`,
    [id, userId],
  );
  const rows = await sql<GameRow>(`select * from games where id = $1`, [id]);
  return rows[0]!;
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
    if (owned[0]) return owned[0];
    // Claim a guest game if the player signs in mid-run.
    const guest = await sql<GameRow>(
      `select * from games where id = $1 and user_id is null limit 1`,
      [gameId],
    );
    if (guest[0]) {
      await sql(`update games set user_id = $2 where id = $1 and user_id is null`, [
        gameId,
        userId,
      ]);
      const claimed = await sql<GameRow>(
        `select * from games where id = $1 limit 1`,
        [gameId],
      );
      return claimed[0] ?? null;
    }
    return null;
  }
  const rows = await sql<GameRow>(
    `select * from games where id = $1 and user_id is null limit 1`,
    [gameId],
  );
  return rows[0] ?? null;
}

export async function recordRound(
  game: GameRow,
  input: RoundInput,
): Promise<{ game: GameRow; finished: boolean; round: PublicRound }> {
  if (game.status !== "active") {
    throw new Error("Game already finished");
  }
  if (game.round_count >= ROUNDS_PER_GAME) {
    throw new Error("Game already has max rounds");
  }

  const roundNumber = game.round_count + 1;
  const roundId = randomUUID();
  await sql(
    `insert into rounds (
      id, game_id, round_number, artifact_title, artifact_source,
      geo_score, time_score, hint_penalty, total_score,
      distance_km, year_delta, guess_lat, guess_lng, guess_year
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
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
    ],
  );

  const finished = roundNumber >= ROUNDS_PER_GAME;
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
    await sql(
      `update games set
         round_count = $2,
         total_score = $3,
         avg_geo = $4,
         avg_time = $5,
         best_round_score = $6,
         worst_round_score = $7,
         status = 'finished',
         finished_at = $8
       where id = $1`,
      [
        game.id,
        roundNumber,
        s.total_score,
        s.avg_geo,
        s.avg_time,
        s.best_round_score,
        s.worst_round_score,
        new Date().toISOString(),
      ],
    );
  } else {
    await sql(
      `update games set
         round_count = $2,
         total_score = total_score + $3
       where id = $1`,
      [game.id, roundNumber, input.totalScore],
    );
  }

  const updated = (await sql<GameRow>(`select * from games where id = $1`, [
    game.id,
  ]))[0]!;

  return {
    game: updated,
    finished,
    round: {
      roundNumber,
      artifactTitle: input.artifactTitle,
      artifactSource: input.artifactSource,
      geoScore: input.geoScore,
      timeScore: input.timeScore,
      hintPenalty: input.hintPenalty,
      totalScore: input.totalScore,
      distanceKm: input.distanceKm,
      yearDelta: input.yearDelta,
    },
  };
}

export async function listRounds(gameId: string): Promise<PublicRound[]> {
  const rows = await sql<{
    round_number: number;
    artifact_title: string | null;
    artifact_source: string | null;
    geo_score: number;
    time_score: number;
    hint_penalty: number;
    total_score: number;
    distance_km: number;
    year_delta: number;
  }>(
    `select round_number, artifact_title, artifact_source,
            geo_score, time_score, hint_penalty, total_score,
            distance_km, year_delta
     from rounds where game_id = $1
     order by round_number asc`,
    [gameId],
  );
  return rows.map((r) => ({
    roundNumber: r.round_number,
    artifactTitle: r.artifact_title,
    artifactSource: r.artifact_source,
    geoScore: r.geo_score,
    timeScore: r.time_score,
    hintPenalty: r.hint_penalty,
    totalScore: r.total_score,
    distanceKm: r.distance_km,
    yearDelta: r.year_delta,
  }));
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
