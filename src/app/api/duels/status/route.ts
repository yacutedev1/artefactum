import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import { duelStatus, getDuelByCode } from "@/lib/duels";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const gameId = searchParams.get("gameId");
    if (!code) return jsonError("missing_fields", "Missing code", 400);
    const duel = await getDuelByCode(code);
    if (!duel) return jsonError("not_found", "Duel not found", 404);
    const status = await duelStatus(duel, gameId);
    return Response.json(status, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
