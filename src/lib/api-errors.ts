import { DbUnavailableError } from "./db";

export type ApiErrorCode =
  | "invalid_json"
  | "invalid_input"
  | "invalid_credentials"
  | "email_taken"
  | "db_unavailable"
  | "forbidden"
  | "server_error"
  | "missing_fields"
  | "invalid_guess"
  | "invalid_token"
  | "game_not_found"
  | "game_finished"
  | "round_conflict"
  | "round_failed"
  | "unauthorized"
  | "not_found"
  | "duel_full";

/** @deprecated alias — auth routes used AuthErrorCode */
export type AuthErrorCode = ApiErrorCode;

export function jsonError(
  code: ApiErrorCode,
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
  const message = err instanceof Error ? err.message : "unknown";
  console.error("db error", message);
  if (/UNIQUE constraint failed:\s*rounds\.game_id/i.test(message)) {
    return jsonError(
      "round_conflict",
      "This round was already saved. Continue to the next artifact or start a new game.",
      409,
    );
  }
  if (/Game already finished/i.test(message)) {
    return jsonError("game_finished", "This game is already finished.", 400);
  }
  if (/Game already has max rounds/i.test(message)) {
    return jsonError("game_finished", "This game already has all rounds.", 400);
  }
  return jsonError("server_error", "Server error", 500);
}
