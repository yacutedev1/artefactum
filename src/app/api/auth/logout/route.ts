import { fromUnknownDbError } from "@/lib/api-errors";
import {
  assertSameOrigin,
  clearSessionCookie,
  destroySessionByToken,
  getSessionToken,
} from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const forbidden = assertSameOrigin(request);
  if (forbidden) return forbidden;

  try {
    const token = await getSessionToken();
    await destroySessionByToken(token);
  } catch (err) {
    // Still clear cookie even if DB is down.
    await clearSessionCookie();
    return fromUnknownDbError(err);
  }
  await clearSessionCookie();

  return Response.json(
    { ok: true },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
