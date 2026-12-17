import { scoreGuess } from "@/lib/scoring";
import { decodeAnswer } from "@/lib/token";
import type { GuessPayload, HintId } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: GuessPayload;
  try {
    body = (await request.json()) as GuessPayload;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const answer = decodeAnswer(body.token);
  if (!answer) {
    return Response.json({ error: "Invalid round token" }, { status: 400 });
  }

  if (
    typeof body.lat !== "number" ||
    typeof body.lng !== "number" ||
    typeof body.year !== "number" ||
    !Number.isFinite(body.lat) ||
    !Number.isFinite(body.lng) ||
    !Number.isFinite(body.year)
  ) {
    return Response.json({ error: "Invalid guess" }, { status: 400 });
  }

  const { normalizeHintId } = await import("@/lib/hints");
  const hints = Array.isArray(body.hintsUsed)
    ? (body.hintsUsed
        .map((h) => normalizeHintId(String(h)))
        .filter(Boolean) as HintId[])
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

  return Response.json(
    { ...scored, answer },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
