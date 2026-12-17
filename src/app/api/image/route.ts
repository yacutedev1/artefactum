const ALLOWED_HOSTS = new Set([
  "images.metmuseum.org",
  "collectionapi.metmuseum.org",
  "openaccess-cdn.clevelandart.org",
  "clevelandart.org",
  "www.clevelandart.org",
]);

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const src = searchParams.get("src");
  if (!src) {
    return new Response("Missing src", { status: 400 });
  }

  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return new Response("Bad src", { status: 400 });
  }

  if (url.protocol !== "https:") {
    return new Response("HTTPS only", { status: 400 });
  }

  const host = url.hostname.toLowerCase();
  const allowed =
    ALLOWED_HOSTS.has(host) ||
    host.endsWith(".metmuseum.org") ||
    host.endsWith(".clevelandart.org");

  if (!allowed) {
    return new Response("Host not allowed", { status: 403 });
  }

  const upstream = await fetch(url.toString(), {
    headers: { Accept: "image/*,*/*" },
  });

  if (!upstream.ok) {
    return new Response("Upstream error", { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") || "image/jpeg";
  const buf = await upstream.arrayBuffer();

  return new Response(buf, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
