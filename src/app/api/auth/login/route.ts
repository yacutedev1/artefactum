import { fromUnknownDbError, jsonError } from "@/lib/api-errors";
import {
  assertSameOrigin,
  createSession,
  normalizeEmail,
  setSessionCookie,
  validateEmail,
  validatePassword,
} from "@/lib/auth";
import { sql } from "@/lib/db";
import { verifyPassword } from "@/lib/password";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  display_name: string | null;
};

export async function POST(request: Request) {
  const forbidden = assertSameOrigin(request);
  if (forbidden) return forbidden;

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("invalid_json", "Invalid JSON", 400);
  }

  const email = normalizeEmail(body.email ?? "");
  const password = body.password ?? "";
  if (!validateEmail(email) || !validatePassword(password)) {
    return jsonError("invalid_credentials", "Invalid credentials", 400);
  }

  try {
    const rows = await sql<UserRow>(
      `select id, email, password_hash, display_name from users where email = $1 limit 1`,
      [email],
    );
    const user = rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return jsonError("invalid_credentials", "Invalid credentials", 401);
    }

    const token = await createSession(user.id);
    await setSessionCookie(token);

    return Response.json(
      {
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
