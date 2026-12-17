import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * buildCommand must be plain `next build`.
 * package.json `build` routes WORKERS_CI → `opennextjs-cloudflare build`;
 * without this override OpenNext would call `npm run build` again and recurse.
 */
const cloudflare = defineCloudflareConfig();

export default {
  ...cloudflare,
  buildCommand: "npx next build",
};
