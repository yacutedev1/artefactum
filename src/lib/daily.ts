import { randomUUID } from "node:crypto";
import { CLASSIC_MODE } from "./game-modes";
import { sql } from "./db";
import { fetchRandomArtifact } from "./museums";
import { scoreGuess } from "./scoring";
import { decodeAnswer } from "./token";
import type {
  ArtifactRound,
  DailyLeaderboardEntry,
  HintId,
} from "./types";
import { utcDayKey } from "./utc-day";

export type DailyChallengeRow = {
  day_key: string;
  artifact_json: string;
  created_at: string | Date;
};

export async function getOrCreateDaily(
  dayKey = utcDayKey(),
): Promise<{ dayKey: string; artifact: ArtifactRound }> {
  const existing = await sql<DailyChallengeRow>(
    `select * from daily_challenges where day_key = $1 limit 1`,
    [dayKey],
  );
  if (existing[0]) {
    return {
      dayKey,
      artifact: JSON.parse(existing[0].artifact_json) as ArtifactRound,
    };
  }
  const artifact = await fetchRandomArtifact(CLASSIC_MODE);
  try {
    await sql(
      `insert into daily_challenges (day_key, artifact_json) values ($1, $2)`,
      [dayKey, JSON.stringify(artifact)],
    );
  } catch {
    // Race: another request inserted first
    const again = await sql<DailyChallengeRow>(
      `select * from daily_challenges where day_key = $1 limit 1`,
      [dayKey],
    );
    if (again[0]) {
      return {
        dayKey,
        artifact: JSON.parse(again[0].artifact_json) as ArtifactRound,
      };
    }
    throw new Error("Could not create daily challenge");
  }
  return { dayKey, artifact };
}

export async function submitDailyGuess(input: {
  dayKey: string;
  token: string;
  lat: number;
  lng: number;
  year: number;
  hintsUsed: HintId[];
  userId: string | null;
  guestKey: string | null;
  displayName: string | null;
}): Promise<{
  scored: ReturnType<typeof scoreGuess> & { answer: NonNullable<ReturnType<typeof decodeAnswer>> };
  alreadyPlayed: boolean;
}> {
  const { artifact } = await getOrCreateDaily(input.dayKey);
  if (artifact.token !== input.token) {
    throw new Error("Token mismatch for daily artifact");
  }
  const answer = decodeAnswer(input.token);
  if (!answer) throw new Error("Invalid token");

  if (input.userId) {
    const prior = await sql<{ id: string }>(
      `select id from daily_attempts where day_key = $1 and user_id = $2 limit 1`,
      [input.dayKey, input.userId],
    );
    if (prior[0]) {
      const scored = scoreGuess({
        guessLat: input.lat,
        guessLng: input.lng,
        guessYear: input.year,
        answerLat: answer.lat,
        answerLng: answer.lng,
        answerYear: answer.year,
        hintsUsed: input.hintsUsed,
      });
      return { scored: { ...scored, answer }, alreadyPlayed: true };
    }
  } else if (input.guestKey) {
    const prior = await sql<{ id: string }>(
      `select id from daily_attempts where day_key = $1 and guest_key = $2 limit 1`,
      [input.dayKey, input.guestKey],
    );
    if (prior[0]) {
      const scored = scoreGuess({
        guessLat: input.lat,
        guessLng: input.lng,
        guessYear: input.year,
        answerLat: answer.lat,
        answerLng: answer.lng,
        answerYear: answer.year,
        hintsUsed: input.hintsUsed,
      });
      return { scored: { ...scored, answer }, alreadyPlayed: true };
    }
  }

  const scored = scoreGuess({
    guessLat: input.lat,
    guessLng: input.lng,
    guessYear: Math.round(input.year),
    answerLat: answer.lat,
    answerLng: answer.lng,
    answerYear: answer.year,
    hintsUsed: input.hintsUsed,
  });

  await sql(
    `insert into daily_attempts (
      id, day_key, user_id, guest_key, display_name,
      distance_km, year_delta, total_score, guess_lat, guess_lng, guess_year
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [
      randomUUID(),
      input.dayKey,
      input.userId,
      input.guestKey,
      input.displayName,
      scored.distanceKm,
      scored.yearDelta,
      scored.total,
      input.lat,
      input.lng,
      Math.round(input.year),
    ],
  );

  return { scored: { ...scored, answer }, alreadyPlayed: false };
}

export async function listDailyLeaderboard(
  dayKey = utcDayKey(),
  limit = 20,
): Promise<DailyLeaderboardEntry[]> {
  const rows = await sql<{
    user_id: string | null;
    display_name: string | null;
    total_score: number | string;
    distance_km: number | string;
    year_delta: number | string;
  }>(
    `select user_id, display_name, total_score, distance_km, year_delta
     from daily_attempts
     where day_key = $1
     order by total_score desc, distance_km asc, year_delta asc
     limit $2`,
    [dayKey, limit],
  );
  return rows.map((r, i) => ({
    rank: i + 1,
    displayName: (r.display_name || "Guest").slice(0, 40),
    totalScore: Number(r.total_score) || 0,
    distanceKm: Number(r.distance_km) || 0,
    yearDelta: Number(r.year_delta) || 0,
    userId: r.user_id,
  }));
}
