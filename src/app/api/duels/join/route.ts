import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import { assertSameOrigin, getCurrentUser } from "@/lib/auth";
import {
  duelMode,
  duelStatus,
  getDuelByCode,
  joinDuel,
  toPublicGame,
} from "@/lib/duels";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const forbidden = assertSameOrigin(request);
  if (forbidden) return forbidden;

  let body: { code?: string; gameId?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("invalid_json", "Invalid JSON", 400);
  }
  if (!body.code?.trim()) {
    return jsonError("missing_fields", "Missing duel code", 400);
  }

  try {
    const user = await getCurrentUser();
    const duel = await getDuelByCode(body.code);
    if (!duel) return jsonError("not_found", "Duel not found", 404);
    const joined = await joinDuel({
      duel,
      userId: user?.id ?? null,
      gameId: body.gameId?.trim() || null,
    });
    const status = await duelStatus(duel, joined.game.id);
    return Response.json(
      {
        code: duel.code,
        game: toPublicGame(joined.game),
        player: joined.player,
        artifact: joined.artifact,
        mode: duelMode(duel),
        status,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "join failed";
    if (/full/i.test(message)) {
      return jsonError("duel_full", message, 409);
    }
    return fromUnknownDbError(err);
  }
}
