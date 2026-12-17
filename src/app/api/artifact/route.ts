import { getCurrentUser } from "@/lib/auth";
import { CLASSIC_MODE } from "@/lib/game-modes";
import {
  artifactForDuelRound,
  getDuelByCode,
} from "@/lib/duels";
import { gameModeOf, getGameForUser } from "@/lib/games";
import { sql } from "@/lib/db";
import { fetchRandomArtifact } from "@/lib/museums";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const gameId = searchParams.get("gameId");
    const duelCode = searchParams.get("duel");
    let mode = CLASSIC_MODE;

    if (gameId) {
      const user = await getCurrentUser();
      const game = await getGameForUser(gameId, user?.id ?? null);
      if (game) {
        mode = gameModeOf(game);
        if (game.duel_id) {
          const duelRows = await sql<{
            id: string;
            code: string;
            rounds: number;
            mode_json: string;
            artifacts_json: string;
            created_by: string | null;
            created_at: string | Date;
          }>(`select * from duels where id = $1 limit 1`, [game.duel_id]);
          const duel = duelRows[0];
          if (duel) {
            const idx = Number(game.round_count) || 0;
            const artifact = await artifactForDuelRound(duel, idx);
            if (artifact) {
              return Response.json(
                { ...artifact, roundId: `${duel.id}-${idx}` },
                { headers: { "Cache-Control": "private, no-store" } },
              );
            }
          }
        }
      }
    } else if (duelCode) {
      const duel = await getDuelByCode(duelCode);
      if (duel) {
        const artifact = await artifactForDuelRound(duel, 0);
        if (artifact) {
          return Response.json(artifact, {
            headers: { "Cache-Control": "private, no-store" },
          });
        }
      }
    }

    const artifact = await fetchRandomArtifact(mode);
    return Response.json(artifact, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load artifact";
    return Response.json(
      { error: message },
      { status: 502, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
