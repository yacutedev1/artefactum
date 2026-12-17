import { fromUnknownDbError } from "@/lib/api-errors";
import { assertSameOrigin, getCurrentUser } from "@/lib/auth";
import { startGame, toPublicGame } from "@/lib/games";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const forbidden = assertSameOrigin(request);
  if (forbidden) return forbidden;

  try {
    const user = await getCurrentUser();
    const game = await startGame(user?.id ?? null);
    return Response.json(
      { game: toPublicGame(game), user: user ?? null },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
