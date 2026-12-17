import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import { assertSameOrigin, getCurrentUser } from "@/lib/auth";
import { DbUnavailableError } from "@/lib/db";
import { getGameForUser, listRounds, recordRound, toPublicGame } from "@/lib/games";
import { scoreGuess } from "@/lib/scoring";
import { decodeAnswer } from "@/lib/token";
import type { HintId } from "@/lib/types";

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
  if (
    typeof body.lat !== "number" ||
    typeof body.lng !== "number" ||
    typeof body.year !== "number" ||
    !Number.isFinite(body.lat) ||
    !Number.isFinite(body.lng) ||
    !Number.isFinite(body.year)
  ) {
    return jsonError(
      "invalid_guess",
      "Invalid guess: place a map pin and choose a year.",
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

    const hints = Array.isArray(body.hintsUsed)
      ? (body.hintsUsed.filter((h) => h === "region" || h === "era") as HintId[])
      : [];

    const scored = scoreGuess({
      guessLat: body.lat,
      guessLng: body.lng,
      guessYear: Math.round(body.year),
      answerLat: answer.lat,
      answerLng: answer.lng,
      answerYear: answer.year,
      hintsUsed: hints,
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
      guessLat: body.lat,
      guessLng: body.lng,
      guessYear: Math.round(body.year),
      answerLat: answer.lat,
      answerLng: answer.lng,
      answerYear: answer.year,
      answerPlaceLabel: answer.placeLabel?.slice(0, 200) ?? null,
      answerYearLabel: answer.yearLabel?.slice(0, 80) ?? null,
    });

    const rounds = recorded.finished
      ? await listRounds(game.id)
      : undefined;

    return Response.json(
      {
        ...scored,
        answer,
        game: toPublicGame(recorded.game),
        finished: recorded.finished,
        round: recorded.round,
        rounds,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    if (err instanceof DbUnavailableError) return fromUnknownDbError(err);
    return fromUnknownDbError(err);
  }
}
