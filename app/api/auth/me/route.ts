import {
  backendUrl,
  clearSessionToken,
  getSessionToken,
  jsonResponse,
} from "@/lib/server-api";

/**
 * GET /api/auth/me — BFF handler.
 * Restores the session on page load: reads the httpOnly cookie and asks the
 * backend's `GET /users/me` for the profile. A missing or expired token
 * clears the cookie and answers 401 (the client resets its auth state).
 */
export async function GET(): Promise<Response> {
  const token = await getSessionToken();
  if (!token) {
    return jsonResponse(
      { success: false, message: "Not signed in." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const upstream = await fetch(backendUrl("/users/me"), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const payload = await upstream.json().catch(() => null);

    if (upstream.status === 401) {
      await clearSessionToken();
      return jsonResponse(
        { success: false, message: "Your session has expired." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!upstream.ok) {
      return jsonResponse(
        (payload as object) ?? {
          success: false,
          message: "Session could not be restored.",
        },
        { status: upstream.status },
      );
    }
    return jsonResponse(payload ?? { success: false, message: "Empty response." }, {
      // The session profile must never be served from an HTTP cache —
      // account switches depend on this response being fresh.
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return jsonResponse(
      {
        success: false,
        message: "Unable to reach the CareSync backend.",
      },
      {
        status: 503,
        headers: {
          "x-caresync-network-error": "1",
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
