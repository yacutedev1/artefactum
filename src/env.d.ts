export {};

declare global {
  /** Minimal D1 typings so the app typechecks without forcing workers-types globally. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface D1Result<T = unknown> {
    success: boolean;
    error?: string;
    results?: T[];
    meta?: Record<string, unknown>;
  }

  interface D1PreparedStatement {
    bind(...values: unknown[]): D1PreparedStatement;
    all<T = unknown>(): Promise<D1Result<T>>;
    first<T = unknown>(colName?: string): Promise<T | null>;
    run(): Promise<D1Result>;
  }

  interface D1Database {
    prepare(query: string): D1PreparedStatement;
    exec(query: string): Promise<D1Result>;
    batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  }

  interface CloudflareEnv {
    /** Artefactum app database (Cloudflare D1). */
    DB?: D1Database;
  }
}
