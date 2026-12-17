import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import { SESSION_COOKIE, SESSION_DAYS } from "./game-config";

export type AuthUser = {
  id: string;
  email: string;
  displayName: string | null;
  streakCurrent?: number;
  streakBest?: number;
  seasonScore?: number;
};

type SessionRow = {
  user_id: string;
  email: string;
  display_name: string | null;
  expires_at: string | Date;
  streak_current?: number | string | null;
  streak_best?: number | string | null;
  season_score?: number | string | null;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function cookieSecure(): boolean {
  return process.env.NODE_ENV === "production";
}

export function assertSameOrigin(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none" || site === "same-site") {
    return null;
  }
  if (site === "cross-site") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const reqHost = new URL(request.url).host;
    const originHost = new URL(origin).host;
    if (reqHost !== originHost) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
  } catch {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const id = randomUUID();
  const expires = new Date();
  expires.setDate(expires.getDate() + SESSION_DAYS);
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [id, userId, tokenHash, expires.toISOString()],
  );
  return token;
}

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: 0,
  });
}

export async function destroySessionByToken(token: string | undefined): Promise<void> {
  if (!token) return;
  await sql(`delete from sessions where token_hash = $1`, [hashToken(token)]);
}

export async function getSessionToken(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = await getSessionToken();
  if (!token) return null;

  let row: SessionRow | undefined;
  try {
    const rows = await sql<SessionRow>(
      `select s.user_id, s.expires_at, u.email, u.display_name,
              u.streak_current, u.streak_best, u.season_score
       from sessions s
       join users u on u.id = s.user_id
       where s.token_hash = $1
       limit 1`,
      [hashToken(token)],
    );
    row = rows[0];
  } catch {
    // Pre-migration DBs lack streak columns — fall back.
    const rows = await sql<SessionRow>(
      `select s.user_id, s.expires_at, u.email, u.display_name
       from sessions s
       join users u on u.id = s.user_id
       where s.token_hash = $1
       limit 1`,
      [hashToken(token)],
    );
    row = rows[0];
  }
  if (!row) return null;
  const expires =
    row.expires_at instanceof Date
      ? row.expires_at
      : new Date(row.expires_at);
  if (Number.isNaN(expires.getTime()) || expires.getTime() < Date.now()) {
    await destroySessionByToken(token);
    return null;
  }
  const n = (v: unknown) => {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "") {
      const x = Number(v);
      if (Number.isFinite(x)) return x;
    }
    return 0;
  };
  return {
    id: row.user_id,
    email: row.email,
    displayName: row.display_name,
    streakCurrent: n(row.streak_current),
    streakBest: n(row.streak_best),
    seasonScore: n(row.season_score),
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function validatePassword(password: string): boolean {
  return typeof password === "string" && password.length >= 8 && password.length <= 200;
}
