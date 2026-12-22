import { clearSessionToken, jsonResponse } from "@/lib/server-api";

/**
 * POST /api/auth/logout — BFF handler.
 * The backend issues stateless JWTs (no server-side session to destroy), so
 * logout simply clears the httpOnly cookie.
 */
export async function POST(): Promise<Response> {
  await clearSessionToken();
  return jsonResponse(
    { success: true, message: "Signed out." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
