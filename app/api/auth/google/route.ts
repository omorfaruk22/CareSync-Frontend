import { jsonResponse } from "@/lib/server-api";
import { authExchange } from "@/lib/server-api";

/**
 * POST /api/auth/google — BFF handler.
 * The browser sends the Google ID token obtained from Google Identity
 * Services; the backend verifies it server-side and returns the profile +
 * JWT, which is stored in the httpOnly session cookie.
 */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const { status, payload, networkError } = await authExchange(
    "/auth/google",
    body,
  );

  if (!payload.success || !payload.data) {
    return jsonResponse(
      { success: false, message: payload.message ?? "Google sign-in failed." },
      {
        status: status === 200 ? 400 : status,
        ...(networkError
          ? { headers: { "x-caresync-network-error": "1" } }
          : {}),
      },
    );
  }

  return jsonResponse(
    {
      success: true,
      message: payload.message ?? "Signed in",
      data: payload.data.user,
    },
    // Account selection must always yield a fresh profile — never cached.
    { headers: { "Cache-Control": "no-store" } },
  );
}
