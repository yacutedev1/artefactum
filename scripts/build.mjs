#!/usr/bin/env node
/**
 * Unified build for Cursor Apps (Next + migrate) and Cloudflare Workers Builds (OpenNext).
 *
 * Workers Builds often autofills `npm run build` and may omit WORKERS_CI.
 * Strategy:
 * 1) Re-entry from OpenNext → plain `next build` only (OPEN_NEXT_BUILD=1)
 * 2) Cursor Apps / forced Next → `next build` + migrate
 * 3) Any CF/CI hint OR non-interactive non-Cursor run → OpenNext (`cf:build`)
 * 4) Local TTY → `next build` + migrate
 *
 * Do not set open-next `buildCommand` to wrap this script — OpenNext must call
 * `npm run build` and hit the OPEN_NEXT_BUILD short-circuit (no recursion).
 */
import { spawnSync } from "node:child_process";

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    ...opts,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function truthy(v) {
  return v === "1" || v === "true" || v === "yes";
}

const insideOpenNext = truthy(process.env.OPEN_NEXT_BUILD);
const isCursorApp = Boolean(process.env.CURSOR_APP_ID?.trim());
const forceNext = truthy(process.env.ARTEFACTUM_NEXT_BUILD);
const forceCf = truthy(process.env.ARTEFACTUM_CF_BUILD);

const cfHint =
  forceCf ||
  truthy(process.env.WORKERS_CI) ||
  Boolean(process.env.WORKERS_CI_BUILD_UUID) ||
  Boolean(process.env.WORKERS_CI_COMMIT_SHA) ||
  Boolean(process.env.WORKERS_CI_BRANCH) ||
  truthy(process.env.CF_PAGES) ||
  Boolean(process.env.CF_PAGES_COMMIT_SHA) ||
  truthy(process.env.CLOUDFLARE) ||
  truthy(process.env.CI);

const looksLocal =
  !cfHint &&
  process.env.NODE_ENV !== "production" &&
  Boolean(process.stdout.isTTY);

if (insideOpenNext) {
  console.log("build: OPEN_NEXT_BUILD=1 → next build only (OpenNext re-entry)");
  run("npx", ["next", "build"]);
  process.exit(0);
}

if (isCursorApp || forceNext) {
  console.log(
    isCursorApp
      ? "build: CURSOR_APP_ID → next build + migrate"
      : "build: ARTEFACTUM_NEXT_BUILD → next build + migrate",
  );
  run("npx", ["next", "build"]);
  run("node", ["scripts/migrate.mjs"]);
  process.exit(0);
}

if (cfHint || !looksLocal) {
  console.log(
    "build: Cloudflare / CI / non-interactive → OpenNext (npm run cf:build)",
  );
  run("npm", ["run", "cf:build"], {
    env: { ...process.env, OPEN_NEXT_BUILD: "1" },
  });
  process.exit(0);
}

console.log("build: local → next build + migrate");
run("npx", ["next", "build"]);
run("node", ["scripts/migrate.mjs"]);
