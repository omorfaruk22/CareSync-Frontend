import { jsonResponse } from "@/lib/server-api";
import { authExchange } from "@/lib/server-api";

/**
 * POST /api/auth/login — BFF handler.
 * Exchanges credentials with the backend, stores its JWT in an httpOnly
 * cookie and returns only the user profile to the browser.
 */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const { status, payload, networkError } = await authExchange(
    "/auth/login",
    body,
  );

  if (!payload.success || !payload.data) {
    return jsonResponse(
      { success: false, message: payload.message ?? "Sign-in failed." },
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
    { headers: { "Cache-Control": "no-store" } },
  );
}
