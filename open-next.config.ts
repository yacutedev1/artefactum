import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Keep default buildCommand (`npm run build`). scripts/build.mjs short-circuits
// when OPEN_NEXT_BUILD=1 so OpenNext does not recurse into cf:build.
export default defineCloudflareConfig();
