import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import { getCurrentUser } from "@/lib/auth";
import { listUserAchievements } from "@/lib/achievements";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("unauthorized", "Sign in required", 401);
    const achievements = await listUserAchievements(user.id);
    return Response.json(
      { achievements },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
