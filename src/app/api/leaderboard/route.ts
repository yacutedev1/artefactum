import { fromUnknownDbError } from "@/lib/api-errors";
import { DbUnavailableError } from "@/lib/db";
import { listLeaderboard } from "@/lib/games";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const entries = await listLeaderboard();
    return Response.json(
      { entries },
      {
        headers: {
          "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        },
      },
    );
  } catch (err) {
    if (err instanceof DbUnavailableError) return fromUnknownDbError(err);
    return fromUnknownDbError(err);
  }
}
