/**
 * Server-side helpers for the CareSync backend integration layer.
 *
 * The browser never talks to the backend directly and never sees a JWT.
 * Next.js route handlers act as a same-origin BFF:
 *
 *   browser ──(httpOnly cookie)──▶ /api/* route handlers ──(Bearer JWT)──▶ backend
 *
 * This keeps the assignment's "no secrets in localStorage" contract while the
 * backend (stateless JWT in the response body) stays untouched.
 */
import { cookies } from "next/headers";

/** Absolute backend API base (server-only; browsers always use `/api`). */
export const BACKEND_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

/** httpOnly session cookie carrying the backend JWT. */
export const SESSION_COOKIE = "caresync_session";

/** Cookie lifetime; the backend JWT expires after JWT_EXPIRES_IN (default 1d). */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE,
};

/** Read the session token (httpOnly — only server code can access it). */
export async function getSessionToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value;
}

/** Persist the backend JWT as an httpOnly cookie after a successful login. */
export async function setSessionToken(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, cookieOptions);
}

/** Drop the session cookie (logout or backend 401). */
export async function clearSessionToken(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Build a backend URL for an API path such as `/auth/login`. */
export function backendUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_BASE}${normalized}`;
}

/** Marker header so the client can treat "BFF cannot reach backend" as a
 *  network error (status 0) and keep its labelled demo-data fallbacks. */
export const NETWORK_ERROR_HEADER = { "x-caresync-network-error": "1" };

/** JSON response helper used by the auth route handlers. */
export function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
}

interface AuthExchangeResult {
  status: number;
  payload: { success?: boolean; message?: string; data?: Record<string, unknown> };
  networkError: boolean;
}

/**
 * Call a backend auth endpoint (`/auth/login`, `/auth/register`,
 * `/auth/google`), persist the returned JWT as an httpOnly cookie and hand
 * back the user object — the browser only ever receives the user profile.
 */
export async function authExchange(
  path: string,
  body: unknown,
): Promise<AuthExchangeResult> {
  try {
    const upstream = await fetch(backendUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
      cache: "no-store",
    });
    const payload = (await upstream.json().catch(() => null)) as
      | AuthExchangeResult["payload"]
      | null;
    const token = payload?.data?.token;
    if (upstream.ok && typeof token === "string" && token) {
      await setSessionToken(token);
    }
    return {
      status: upstream.status,
      payload: payload ?? { success: false, message: "Invalid backend response." },
      networkError: false,
    };
  } catch {
    return {
      status: 503,
      payload: {
        success: false,
        message: "Unable to reach the CareSync backend. Please try again.",
      },
      networkError: true,
    };
  }
}
