import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
  dbDriver?: "d1" | "pg" | "pglite";
};

export class DbUnavailableError extends Error {
  code = "db_unavailable" as const;
  constructor(message = "Database unavailable") {
    super(message);
    this.name = "DbUnavailableError";
  }
}

/**
 * Convert Postgres-style $N placeholders to D1/SQLite ?
 * and reorder bind values to match appearance order.
 *
 * Critical: naive `$\\d+` → `?` breaks queries like
 * `SET x = $2 WHERE id = $1` (D1 would bind id into x).
 */
export function toD1Query(
  text: string,
  params: unknown[] = [],
): { sql: string; params: unknown[] } {
  const indices: number[] = [];
  const sql = text.replace(/\$(\d+)/g, (_, n: string) => {
    indices.push(Number(n) - 1);
    return "?";
  });
  return { sql, params: indices.map((i) => params[i]) };
}

/** @deprecated use toD1Query — kept for tests */
export function toD1Sql(text: string): string {
  return toD1Query(text).sql;
}

type CfEnv = { DB?: D1Database };

async function getCloudflareEnv(): Promise<CfEnv | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = getCloudflareContext();
    return (ctx?.env as CfEnv | undefined) ?? null;
  } catch {
    return null;
  }
}

function isSelectSql(text: string): boolean {
  return /^\s*(select|with)\b/i.test(text);
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  // 1) Cloudflare Workers runtime (OpenNext): prefer D1
  const cfEnv = await getCloudflareEnv();
  if (cfEnv) {
    if (!cfEnv.DB) {
      throw new DbUnavailableError(
        "D1 binding DB is missing: add d1_databases in wrangler.jsonc, create artefactum-db, migrate, redeploy",
      );
    }
    cache.dbDriver = "d1";
    try {
      const mapped = toD1Query(text, params);
      const stmt = cfEnv.DB.prepare(mapped.sql);
      const bound = mapped.params.length
        ? stmt.bind(...mapped.params)
        : stmt;
      if (isSelectSql(text)) {
        const result = await bound.all<T>();
        if (!result.success && result.error) {
          throw new Error(result.error);
        }
        return (result.results ?? []) as T[];
      }
      const result = await bound.run();
      if (!result.success && result.error) {
        throw new Error(result.error);
      }
      return [] as T[];
    } catch (err) {
      if (err instanceof DbUnavailableError) throw err;
      const message = err instanceof Error ? err.message : String(err);
      if (/no such table/i.test(message)) {
        throw new DbUnavailableError(
          "D1 schema missing: apply migrations/d1 with wrangler d1 migrations apply",
        );
      }
      throw err;
    }
  }

  // 2) Cursor Apps / any host with Postgres
  if (databaseUrl !== "") {
    cache.dbDriver = "pg";
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await cache.dbPool.query(text, params)).rows as T[];
  }

  // 3) Published Cursor App without DATABASE_URL
  const building =
    process.env.npm_lifecycle_event === "build" ||
    process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building) {
    throw new DbUnavailableError(
      "DATABASE_URL is not set: declare the database in cursor-app.json and publish again",
    );
  }

  // 4) Local Next.js: PGlite
  cache.dbDriver = "pglite";
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

export function getDbDriver(): string | undefined {
  return cache.dbDriver;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(process.env.NODE_ENV === "production" ? undefined : ".pglite");
  try {
    await db.exec(
      "create table if not exists schema_migrations (name text primary key)",
    );
    const done = new Set(
      (
        await db.query<{ name: string }>("select name from schema_migrations")
      ).rows.map((r) => r.name),
    );
    const topLevel = (await readdir("migrations").catch(() => [])).filter(
      (f) => f.endsWith(".sql"),
    );
    for (const file of topLevel.filter((f) => !done.has(f)).sort()) {
      const migration = await readFile(`migrations/${file}`, "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [
          file,
        ]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}
