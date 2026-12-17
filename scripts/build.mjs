#!/usr/bin/env node
/**
 * Unified build entry for Cursor Apps + Cloudflare Workers Builds.
 *
 * Workers Builds dashboard often autofills `npm run build` (plain Next),
 * which skips OpenNext and leaves `.open-next/worker.js` missing → deploy fails.
 * When WORKERS_CI=1, route to `opennextjs-cloudflare build` instead.
 *
 * OpenNext itself must NOT re-enter this script: open-next.config.ts sets
 * buildCommand to `next build` to break the recursion.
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

const onWorkersCi = process.env.WORKERS_CI === "1";

if (onWorkersCi) {
  console.log("build: WORKERS_CI=1 → OpenNext Cloudflare bundle (npm run cf:build)");
  run("npm", ["run", "cf:build"]);
} else {
  console.log("build: local / Cursor → next build + migrate");
  run("npx", ["next", "build"]);
  run("node", ["scripts/migrate.mjs"]);
}
