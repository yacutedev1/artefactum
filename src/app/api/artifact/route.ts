import { getCurrentUser } from "@/lib/auth";
import { CLASSIC_MODE } from "@/lib/game-modes";
import { gameModeOf, getGameForUser } from "@/lib/games";
import { fetchRandomArtifact } from "@/lib/museums";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const gameId = searchParams.get("gameId");
    let mode = CLASSIC_MODE;
    if (gameId) {
      const user = await getCurrentUser();
      const game = await getGameForUser(gameId, user?.id ?? null);
      if (game) mode = gameModeOf(game);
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
