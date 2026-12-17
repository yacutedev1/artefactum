import { fromUnknownDbError } from "@/lib/api-errors";
import { getCurrentUser } from "@/lib/auth";
import { getOrCreateDaily, listDailyLeaderboard } from "@/lib/daily";
import { sql } from "@/lib/db";
import { utcDayKey } from "@/lib/utc-day";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const dayKey = utcDayKey();
    const { artifact } = await getOrCreateDaily(dayKey);
    const board = await listDailyLeaderboard(dayKey);
    const user = await getCurrentUser();
    let alreadyPlayed = false;
    if (user) {
      const rows = await sql<{ id: string }>(
        `select id from daily_attempts where day_key = $1 and user_id = $2 limit 1`,
        [dayKey, user.id],
      );
      alreadyPlayed = Boolean(rows[0]);
    }
    // Strip title/medium for photo vibe until after guess — daily always photo-soft:
    // clients hide title until reveal; still send for reveal scoring token.
    return Response.json(
      {
        dayKey,
        timezone: "UTC",
        alreadyPlayed,
        artifact: {
          ...artifact,
          // Keep fields; UI hides until submit
        },
        leaderboard: board,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
