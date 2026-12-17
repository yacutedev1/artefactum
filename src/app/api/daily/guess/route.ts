import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import { assertSameOrigin, getCurrentUser } from "@/lib/auth";
import { evaluateAchievements } from "@/lib/achievements";
import { submitDailyGuess, listDailyLeaderboard } from "@/lib/daily";
import { touchStreak } from "@/lib/games";
import { normalizeHintId } from "@/lib/hints";
import type { HintId } from "@/lib/types";
import { utcDayKey } from "@/lib/utc-day";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const forbidden = assertSameOrigin(request);
  if (forbidden) return forbidden;

  let body: {
    token?: string;
    lat?: number;
    lng?: number;
    year?: number;
    hintsUsed?: HintId[];
    guestKey?: string;
    displayName?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("invalid_json", "Invalid JSON", 400);
  }

  if (
    !body.token ||
    typeof body.lat !== "number" ||
    typeof body.lng !== "number" ||
    typeof body.year !== "number"
  ) {
    return jsonError("invalid_guess", "Need token, lat, lng, year", 400);
  }

  const hints = Array.isArray(body.hintsUsed)
    ? (body.hintsUsed
        .map((h) => normalizeHintId(h))
        .filter(Boolean) as HintId[])
    : [];

  try {
    const user = await getCurrentUser();
    const dayKey = utcDayKey();
    const result = await submitDailyGuess({
      dayKey,
      token: body.token,
      lat: body.lat,
      lng: body.lng,
      year: body.year,
      hintsUsed: hints,
      userId: user?.id ?? null,
      guestKey: user ? null : body.guestKey?.slice(0, 64) || null,
      displayName:
        user?.displayName ||
        user?.email?.split("@")[0] ||
        body.displayName?.slice(0, 40) ||
        "Guest",
    });

    let streak: { current: number; best: number } | undefined;
    let achievementsUnlocked;
    if (user && !result.alreadyPlayed) {
      streak = await touchStreak(user.id, dayKey);
      achievementsUnlocked = await evaluateAchievements({
        userId: user.id,
        rounds: [
          {
            roundNumber: 1,
            artifactTitle: null,
            artifactSource: null,
            geoScore: result.scored.geoScore,
            timeScore: result.scored.timeScore,
            hintPenalty: result.scored.hintPenalty,
            totalScore: result.scored.total,
            distanceKm: result.scored.distanceKm,
            yearDelta: result.scored.yearDelta,
            guessLat: body.lat,
            guessLng: body.lng,
            guessYear: body.year,
            answerLat: result.scored.answer.lat,
            answerLng: result.scored.answer.lng,
            answerYear: result.scored.answer.year,
            answerPlaceLabel: result.scored.answer.placeLabel,
            answerYearLabel: result.scored.answer.yearLabel,
          },
        ],
        finishedGamesCount: 0,
        streakCurrent: streak.current,
        photoOnly: false,
      });
    }

    const leaderboard = await listDailyLeaderboard(dayKey);
    return Response.json(
      {
        ...result.scored,
        alreadyPlayed: result.alreadyPlayed,
        dayKey,
        leaderboard,
        streak,
        achievementsUnlocked,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
