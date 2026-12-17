import { fromUnknownDbError } from "@/lib/api-errors";
import { DbUnavailableError } from "@/lib/db";
import { listLeaderboard, listSeasonLeaderboard } from "@/lib/games";
import { seasonBoundsUtc, utcMonthKey } from "@/lib/utc-day";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const modeKey = searchParams.get("modeKey");
    const scope = searchParams.get("scope"); // "mode" | "all" | "season" | "month"
    if (scope === "season" || scope === "month") {
      let start: string;
      let end: string;
      let label: string;
      if (scope === "month") {
        const key = utcMonthKey();
        const [y, m] = key.split("-").map(Number);
        start = `${key}-01T00:00:00.000Z`;
        const next =
          m === 12
            ? `${y! + 1}-01-01T00:00:00.000Z`
            : `${y}-${String(m! + 1).padStart(2, "0")}-01T00:00:00.000Z`;
        end = next;
        label = key;
      } else {
        const b = seasonBoundsUtc();
        start = b.start;
        end = b.end;
        label = b.label;
      }
      const entries = await listSeasonLeaderboard({
        startIso: start,
        endIso: end,
      });
      return Response.json(
        { entries, scope, label, timezone: "UTC" },
        {
          headers: {
            "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
          },
        },
      );
    }
    const filter = scope === "mode" && modeKey ? modeKey : null;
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
