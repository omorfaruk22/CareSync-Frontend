import {
  BACKEND_BASE,
  NETWORK_ERROR_HEADER,
  getSessionToken,
} from "@/lib/server-api";

/**
 * Same-origin catch-all proxy: `/api/<anything>` → `${NEXT_PUBLIC_API_URL}/<anything>`.
 *
 * More specific routes (app/api/auth/*) win over this catch-all. The BFF
 * attaches the httpOnly session cookie as an `Authorization: Bearer` header
 * for the backend, which issues stateless JWTs. When the backend cannot be
 * reached, the response carries `x-caresync-network-error: 1` so the client
 * can surface its labelled offline/demo states instead of a generic error.
 */

async function handle(request: Request): Promise<Response> {
  // Preserve the original (encoded) path below /api — no re-joining surprises.
  const requestUrl = new URL(request.url);
  const upstreamPath = requestUrl.pathname.replace(/^\/api/, "") || "/";
  const target = `${BACKEND_BASE}${upstreamPath}${requestUrl.search}`;

  const headers: Record<string, string> = {};
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  const token = await getSessionToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const method = request.method.toUpperCase();
  const hasBody = !["GET", "HEAD"].includes(method);

  try {
    const upstream = await fetch(target, {
      method,
      headers,
      body: hasBody ? await request.text() : undefined,
      cache: "no-store",
      redirect: "manual",
    });
    const text = await upstream.text();
    const upstreamType = upstream.headers.get("content-type");
    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstreamType ?? "application/json",
      },
    });
  } catch {
    return new Response(
      JSON.stringify({
        success: false,
        message: "Unable to reach the CareSync backend. Please try again.",
      }),
      {
        status: 503,
        headers: {
          "Content-Type": "application/json",
          ...NETWORK_ERROR_HEADER,
        },
      },
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handle(request);
}

export async function POST(request: Request): Promise<Response> {
  return handle(request);
}

export async function PUT(request: Request): Promise<Response> {
  return handle(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return handle(request);
}

export async function DELETE(request: Request): Promise<Response> {
  return handle(request);
}
