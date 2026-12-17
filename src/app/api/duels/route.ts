import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import { assertSameOrigin, getCurrentUser } from "@/lib/auth";
import { createDuel, duelMode, toPublicGame, joinDuel } from "@/lib/duels";
import { fetchArtifactPack } from "@/lib/museums";
import { normalizeMode } from "@/lib/game-modes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Create a duel: same artifact pack for two players. */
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
    const pack = await fetchArtifactPack(mode.rounds, mode);
    const duel = await createDuel({
      mode,
      artifacts: pack,
      createdBy: user?.id ?? null,
    });
    const joined = await joinDuel({ duel, userId: user?.id ?? null });
    return Response.json(
      {
        code: duel.code,
        duelId: duel.id,
        sharePath: `/?duel=${duel.code}`,
        game: toPublicGame(joined.game),
        player: joined.player,
        artifact: joined.artifact,
        mode: duelMode(duel),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
