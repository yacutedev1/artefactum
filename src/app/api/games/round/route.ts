import { evaluateAchievements } from "@/lib/achievements";
import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import { assertSameOrigin, getCurrentUser } from "@/lib/auth";
import { DbUnavailableError } from "@/lib/db";
import { normalizeHintId } from "@/lib/hints";
import {
  addSeasonScore,
  countFinishedGames,
  gameModeOf,
  getGameForUser,
  listRounds,
  recordRound,
  toPublicGame,
  touchStreak,
} from "@/lib/games";
import { scoreGuess } from "@/lib/scoring";
import { decodeAnswer } from "@/lib/token";
import type { HintId } from "@/lib/types";
import { utcDayKey } from "@/lib/utc-day";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const forbidden = assertSameOrigin(request);
  if (forbidden) return forbidden;

  let body: {
    gameId?: string;
    token?: string;
    lat?: number;
    lng?: number;
    year?: number;
    hintsUsed?: HintId[];
    artifactTitle?: string;
    artifactSource?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("invalid_json", "Invalid JSON", 400);
  }

  if (!body.gameId || !body.token) {
    return jsonError(
      "missing_fields",
      "Missing gameId or round token. Start a new game.",
      400,
    );
  }

  const answer = decodeAnswer(body.token);
  if (!answer) {
    return jsonError(
      "invalid_token",
      "Invalid or expired round token. Load the next artifact.",
      400,
    );
  }

  try {
    const user = await getCurrentUser();
    const game = await getGameForUser(body.gameId, user?.id ?? null);
    if (!game) {
      return jsonError(
        "game_not_found",
        "Game not found for this account. Start a new game (old guest games cannot be resumed after login).",
        404,
      );
    }

    const mode = gameModeOf(game);
    const needPlace = mode.scoring !== "time";
    const needTime = mode.scoring !== "place";

    const hasLat =
      typeof body.lat === "number" && Number.isFinite(body.lat);
    const hasLng =
      typeof body.lng === "number" && Number.isFinite(body.lng);
    const hasYear =
      typeof body.year === "number" && Number.isFinite(body.year);

    if (needPlace && (!hasLat || !hasLng)) {
      return jsonError(
        "invalid_guess",
        "Invalid guess: place a map pin.",
        400,
      );
    }
    if (needTime && !hasYear) {
      return jsonError(
        "invalid_guess",
        "Invalid guess: choose a year.",
        400,
      );
    }

    const guessLat = needPlace ? body.lat! : answer.lat;
    const guessLng = needPlace ? body.lng! : answer.lng;
    const guessYear = needTime ? Math.round(body.year!) : answer.year;

    const hints = Array.isArray(body.hintsUsed)
      ? (body.hintsUsed
          .map((h) => normalizeHintId(String(h)))
          .filter(Boolean) as HintId[])
      : [];

    const scored = scoreGuess({
      guessLat,
      guessLng,
      guessYear,
      answerLat: answer.lat,
      answerLng: answer.lng,
      answerYear: answer.year,
      hintsUsed: hints,
      scoring: mode.scoring,
    });

    const recorded = await recordRound(game, {
      artifactTitle: body.artifactTitle?.slice(0, 300) ?? answer.placeLabel,
      artifactSource: body.artifactSource?.slice(0, 40) ?? null,
      geoScore: scored.geoScore,
      timeScore: scored.timeScore,
      hintPenalty: scored.hintPenalty,
      totalScore: scored.total,
      distanceKm: scored.distanceKm,
      yearDelta: scored.yearDelta,
      guessLat,
      guessLng,
      guessYear,
      answerLat: answer.lat,
      answerLng: answer.lng,
      answerYear: answer.year,
      answerPlaceLabel: answer.placeLabel?.slice(0, 200) ?? null,
      answerYearLabel: answer.yearLabel?.slice(0, 80) ?? null,
    });

    const rounds = recorded.finished
      ? await listRounds(game.id)
      : undefined;

    let achievementsUnlocked;
    let streak: { current: number; best: number } | undefined;
    if (recorded.finished && user) {
      streak = await touchStreak(user.id, utcDayKey());
      await addSeasonScore(user.id, recorded.game.total_score);
      const finishedCount = await countFinishedGames(user.id);
      achievementsUnlocked = await evaluateAchievements({
        userId: user.id,
        rounds: rounds ?? [recorded.round],
        finishedGamesCount: finishedCount,
        streakCurrent: streak.current,
        photoOnly: mode.photoOnly,
      });
    }

    return Response.json(
      {
        ...scored,
        answer,
        game: toPublicGame(recorded.game),
        finished: recorded.finished,
        round: recorded.round,
        rounds,
        achievementsUnlocked,
        streak,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    if (err instanceof DbUnavailableError) return fromUnknownDbError(err);
    return fromUnknownDbError(err);
  }
}
