import { fromUnknownDbError } from "@/lib/api-errors";
import { DbUnavailableError } from "@/lib/db";
import { listLeaderboard } from "@/lib/games";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const modeKey = searchParams.get("modeKey");
    const scope = searchParams.get("scope"); // "mode" | "all" (default all)
    const filter =
      scope === "mode" && modeKey ? modeKey : null;
    const entries = await listLeaderboard(filter);
    return Response.json(
      { entries, scope: filter ? "mode" : "all", modeKey: filter },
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
