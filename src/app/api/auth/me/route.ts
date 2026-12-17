import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  return Response.json(
    { user },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
