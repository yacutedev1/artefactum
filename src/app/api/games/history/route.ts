import { fromUnknownDbError } from "@/lib/api-errors";
import { getCurrentUser } from "@/lib/auth";
import { listRounds, listUserGames } from "@/lib/games";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json(
        { error: "Unauthorized", games: [] },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const { searchParams } = new URL(request.url);
    const gameId = searchParams.get("gameId");
    if (gameId) {
      const games = await listUserGames(user.id);
      const game = games.find((g) => g.id === gameId);
      if (!game) {
        return Response.json({ error: "Not found" }, { status: 404 });
      }
      const rounds = await listRounds(gameId);
      return Response.json(
        { game, rounds },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const games = await listUserGames(user.id);
    return Response.json(
      { games },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
