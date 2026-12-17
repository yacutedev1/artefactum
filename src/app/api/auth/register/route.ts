import { randomUUID } from "node:crypto";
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
import { hashPassword } from "@/lib/password";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const forbidden = assertSameOrigin(request);
  if (forbidden) return forbidden;

  let body: { email?: string; password?: string; displayName?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("invalid_json", "Invalid JSON", 400);
  }

  const email = normalizeEmail(body.email ?? "");
  const password = body.password ?? "";
  const displayName =
    typeof body.displayName === "string" && body.displayName.trim()
      ? body.displayName.trim().slice(0, 80)
      : null;

  if (!validateEmail(email)) {
    return jsonError("invalid_input", "Invalid email", 400);
  }
  if (!validatePassword(password)) {
    return jsonError(
      "invalid_input",
      "Password must be 8–200 characters",
      400,
    );
  }

  try {
    const existing = await sql<{ id: string }>(
      `select id from users where email = $1 limit 1`,
      [email],
    );
    if (existing[0]) {
      return jsonError("email_taken", "Email already registered", 409);
    }

    const id = randomUUID();
    const passwordHash = await hashPassword(password);
    await sql(
      `insert into users (id, email, password_hash, display_name)
       values ($1, $2, $3, $4)`,
      [id, email, passwordHash, displayName],
    );

    const token = await createSession(id);
    await setSessionCookie(token);

    return Response.json(
      { user: { id, email, displayName } },
      { status: 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return fromUnknownDbError(err);
  }
}
