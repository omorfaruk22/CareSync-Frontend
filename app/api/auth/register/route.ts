import { jsonResponse } from "@/lib/server-api";
import { authExchange } from "@/lib/server-api";

/**
 * POST /api/auth/register — BFF handler.
 * Maps the frontend registration roles (`user` / `operator`) onto the
 * backend's `User` / `Operator` enum, forwards the request, then persists
 * the session cookie. Only the created user profile reaches the browser.
 */
export async function POST(request: Request): Promise<Response> {
  let raw: Record<string, unknown>;
  try {
    raw = (await request.json()) as Record<string, unknown>;
  } catch {
    raw = {};
  }

  const role = raw.role === "operator" ? "Operator" : "User";
  const avatar =
    typeof raw.avatar === "string" && /^https?:\/\//.test(raw.avatar)
      ? raw.avatar
      : undefined;

  const { status, payload, networkError } = await authExchange(
    "/auth/register",
    {
      name: raw.name,
      email: raw.email,
      password: raw.password,
      role,
      ...(avatar ? { avatar } : {}),
    },
  );

  if (!payload.success || !payload.data) {
    return jsonResponse(
      { success: false, message: payload.message ?? "Registration failed." },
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
      message: payload.message ?? "Registered",
      data: payload.data.user,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
