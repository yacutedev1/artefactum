import { fromUnknownDbError } from "@/lib/api-errors";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return Response.json(
      { user },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    // Treat DB outage as signed-out for page boot, but expose code for UI.
    const res = fromUnknownDbError(err);
    if (res.status === 503) {
      return Response.json(
        { user: null, code: "db_unavailable" },
        { status: 200, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    return res;
  }
}
