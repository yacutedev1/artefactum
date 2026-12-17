import { randomUUID } from "node:crypto";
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
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = normalizeEmail(body.email ?? "");
  const password = body.password ?? "";
  const displayName =
    typeof body.displayName === "string" && body.displayName.trim()
      ? body.displayName.trim().slice(0, 80)
      : null;

  if (!validateEmail(email) || !validatePassword(password)) {
    return Response.json(
      { error: "Invalid email or password (min 8 characters)" },
      { status: 400 },
    );
  }

  const existing = await sql<{ id: string }>(
    `select id from users where email = $1 limit 1`,
    [email],
  );
  if (existing[0]) {
    return Response.json({ error: "Email already registered" }, { status: 409 });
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
}
