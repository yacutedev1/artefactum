import { fetchCatalogStats } from "@/lib/museums";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const stats = await fetchCatalogStats();
    return Response.json(stats, {
      headers: { "Cache-Control": "public, max-age=3600" },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load catalog";
    return Response.json({ error: message }, { status: 502 });
  }
}
