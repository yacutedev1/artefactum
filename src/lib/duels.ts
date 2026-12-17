import { randomBytes, randomUUID } from "node:crypto";
import { sql } from "./db";
import {
  CLASSIC_MODE,
  normalizeMode,
  parseModeJson,
  type GameMode,
} from "./game-modes";
import { listRounds, startGame, toPublicGame, type GameRow } from "./games";
import type { ArtifactRound, DuelStatus, PublicGameMode } from "./types";

export type DuelRow = {
  id: string;
  code: string;
  rounds: number;
  mode_json: string;
  artifacts_json: string;
  created_by: string | null;
  created_at: string | Date;
};

function makeCode(): string {
  return randomBytes(4).toString("hex"); // 8 chars
}

export async function createDuel(input: {
  mode: unknown;
  artifacts: ArtifactRound[];
  createdBy: string | null;
}): Promise<DuelRow> {
  const mode = normalizeMode(input.mode ?? CLASSIC_MODE);
  const rounds = mode.rounds;
  if (input.artifacts.length < rounds) {
    throw new Error("Not enough artifacts for duel");
  }
  const pack = input.artifacts.slice(0, rounds);
  const id = randomUUID();
  const code = makeCode();
  await sql(
    `insert into duels (id, code, rounds, mode_json, artifacts_json, created_by)
     values ($1, $2, $3, $4, $5, $6)`,
    [id, code, rounds, JSON.stringify(mode), JSON.stringify(pack), input.createdBy],
  );
  const rows = await sql<DuelRow>(`select * from duels where id = $1`, [id]);
  return rows[0]!;
}

export async function getDuelByCode(code: string): Promise<DuelRow | null> {
  const rows = await sql<DuelRow>(
    `select * from duels where lower(code) = lower($1) limit 1`,
    [code.trim()],
  );
  return rows[0] ?? null;
}

export function duelArtifacts(duel: DuelRow): ArtifactRound[] {
  try {
    return JSON.parse(duel.artifacts_json) as ArtifactRound[];
  } catch {
    return [];
  }
}

export function duelMode(duel: DuelRow): GameMode {
  return parseModeJson(duel.mode_json);
}

export async function joinDuel(input: {
  duel: DuelRow;
  userId: string | null;
  /** Resume this game if already joined (signed-in or guest). */
  gameId?: string | null;
}): Promise<{ game: GameRow; player: number; artifact: ArtifactRound }> {
  if (input.userId) {
    const existing = await sql<GameRow>(
      `select * from games where duel_id = $1 and user_id = $2 limit 1`,
      [input.duel.id, input.userId],
    );
    if (existing[0]) {
      const player = Number(existing[0].duel_player ?? 1);
      const pack = duelArtifacts(input.duel);
      const idx = Math.min(
        Number(existing[0].round_count) || 0,
        pack.length - 1,
      );
      return {
        game: existing[0],
        player,
        artifact: pack[Math.max(0, idx)]!,
      };
    }
  } else if (input.gameId) {
    const existing = await sql<GameRow>(
      `select * from games where id = $1 and duel_id = $2 limit 1`,
      [input.gameId, input.duel.id],
    );
    if (existing[0]) {
      const player = Number(existing[0].duel_player ?? 1);
      const pack = duelArtifacts(input.duel);
      const idx = Math.min(
        Number(existing[0].round_count) || 0,
        pack.length - 1,
      );
      return {
        game: existing[0],
        player,
        artifact: pack[Math.max(0, idx)]!,
      };
    }
  }

  const slots = await sql<{ n: number | string }>(
    `select count(*) as n from games where duel_id = $1`,
    [input.duel.id],
  );
  const taken = Number(slots[0]?.n ?? 0);
  if (taken >= 2) {
    throw new Error("Duel is full");
  }
  const slot = taken + 1;
  const mode = duelMode(input.duel);
  const game = await startGame(input.userId, mode);
  await sql(
    `update games set duel_id = $1, duel_player = $2 where id = $3`,
    [input.duel.id, slot, game.id],
  );
  const updated = (
    await sql<GameRow>(`select * from games where id = $1`, [game.id])
  )[0]!;
  const pack = duelArtifacts(input.duel);
  return { game: updated, player: slot, artifact: pack[0]! };
}

export async function artifactForDuelRound(
  duel: DuelRow,
  roundIndex0: number,
): Promise<ArtifactRound | null> {
  const pack = duelArtifacts(duel);
  return pack[roundIndex0] ?? null;
}

export async function duelStatus(
  duel: DuelRow,
  viewerGameId: string | null,
): Promise<DuelStatus> {
  const games = await sql<
    GameRow & { display_name: string | null; email: string | null }
  >(
    `select g.*, u.display_name, u.email
     from games g
     left join users u on u.id = g.user_id
     where g.duel_id = $1
     order by g.duel_player asc, g.started_at asc`,
    [duel.id],
  );

  const players = [];
  for (const g of games.slice(0, 2)) {
    const label =
      g.display_name?.trim() ||
      (g.email ? g.email.split("@")[0] : null) ||
      `Player ${g.duel_player ?? "?"}`;
    players.push({
      player: Number(g.duel_player ?? 0),
      displayName: label.slice(0, 40),
      totalScore: Number(g.total_score) || 0,
      roundCount: Number(g.round_count) || 0,
      finished: g.status === "finished",
      gameId: g.id,
    });
  }

  const you = viewerGameId
    ? games.find((g) => g.id === viewerGameId)
    : undefined;

  const roundLists = await Promise.all(
    players.map(async (p) => ({
      player: p.player,
      rounds: await listRounds(p.gameId),
    })),
  );

  const compare = [];
  for (let i = 1; i <= duel.rounds; i++) {
    const a = roundLists[0]?.rounds.find((r) => r.roundNumber === i);
    const b = roundLists[1]?.rounds.find((r) => r.roundNumber === i);
    const youIsFirst = you && Number(you.duel_player) === players[0]?.player;
    compare.push({
      roundNumber: i,
      you: you
        ? youIsFirst
          ? (a?.totalScore ?? null)
          : (b?.totalScore ?? null)
        : (a?.totalScore ?? null),
      opponent: you
        ? youIsFirst
          ? (b?.totalScore ?? null)
          : (a?.totalScore ?? null)
        : (b?.totalScore ?? null),
      artifactTitle: a?.artifactTitle ?? b?.artifactTitle ?? null,
    });
  }

  return {
    code: duel.code,
    rounds: duel.rounds,
    mode: normalizeMode(parseModeJson(duel.mode_json)) as PublicGameMode,
    youPlayer: you ? Number(you.duel_player) : null,
    players,
    compare,
  };
}

export { toPublicGame };
