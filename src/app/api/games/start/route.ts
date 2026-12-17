import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import { assertSameOrigin, getCurrentUser } from "@/lib/auth";
import { normalizeMode } from "@/lib/game-modes";
import { startGame, toPublicGame } from "@/lib/games";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const forbidden = assertSameOrigin(request);
  if (forbidden) return forbidden;

  let body: { mode?: unknown } = {};
  try {
    const text = await request.text();
    if (text) body = JSON.parse(text) as typeof body;
  } catch {
    return jsonError("invalid_json", "Invalid JSON", 400);
  }

  try {
    const user = await getCurrentUser();
    const mode = normalizeMode(body.mode);
    const game = await startGame(user?.id ?? null, mode);
    return Response.json(
      { game: toPublicGame(game), user: user ?? null, mode },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
