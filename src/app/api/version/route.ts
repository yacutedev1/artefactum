export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Deploy smoke marker — curl /api/version after CF redeploy. */
export async function GET() {
  return Response.json(
    {
      ok: true,
      app: "artefactum",
      api: "2026-12-17-duel-ui-polish",
      features: [
        "d1-placeholder-remap",
        "results-map",
        "account-history-detail",
        "leaderboard",
        "game-modes",
        "photo-only",
        "duel",
        "duel-resume-poll",
        "daily-utc",
        "daily-in-leaderboard",
        "achievements-vitrine",
        "mode-experience-picker",
        "hints-continent-century-material",
        "streak-season",
      ],
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
