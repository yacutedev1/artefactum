import { DbUnavailableError } from "./db";

export type AuthErrorCode =
  | "invalid_json"
  | "invalid_input"
  | "invalid_credentials"
  | "email_taken"
  | "db_unavailable"
  | "forbidden"
  | "server_error";

export function jsonError(
  code: AuthErrorCode,
  error: string,
  status: number,
): Response {
  return Response.json(
    { error, code },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export function fromUnknownDbError(err: unknown): Response {
  if (err instanceof DbUnavailableError) {
    return jsonError(
      "db_unavailable",
      "Database unavailable. On Cloudflare, bind D1 (DB) and apply migrations.",
      503,
    );
  }
  console.error("auth/db error", err instanceof Error ? err.message : "unknown");
  return jsonError("server_error", "Server error", 500);
}
