export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Deploy smoke marker — curl /api/version after CF redeploy. */
export async function GET() {
  return Response.json(
    {
      ok: true,
      app: "artefactum",
      api: "2026-12-17-map-lk-leaderboard",
      features: [
        "d1-placeholder-remap",
        "round-max-from-db",
        "typed-round-errors",
        "results-map",
        "account-history-detail",
        "leaderboard",
      ],
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
