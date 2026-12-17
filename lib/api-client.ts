/**
 * Centralized API client for CareSync.
 *
 * Transport architecture (documented in README.md):
 * - In the browser every request goes to the same-origin Next.js BFF
 *   (`/api/*` route handlers). The BFF holds the backend JWT in an httpOnly
 *   cookie and forwards it as `Authorization: Bearer …` — the browser never
 *   sees or stores a token (no localStorage secrets).
 * - On the server (generateMetadata etc.) requests go straight to
 *   NEXT_PUBLIC_API_URL (e.g. http://localhost:5000/api).
 * - A BFF response carrying `x-caresync-network-error: 1` means the backend
 *   is unreachable and is surfaced as ApiError(status 0) so the labelled
 *   offline/demo fallbacks keep working.
 * - Success payloads look like `{ success, message, data }`; errors look
 *   like `{ success: false, message, details? }`.
 */

const SERVER_API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

/** Server code hits the backend directly; the browser goes through `/api`. */
export const API_BASE =
  typeof window === "undefined" ? SERVER_API_BASE : "/api";

/** Event fired globally when the backend answers 401 so auth state can reset. */
export const UNAUTHORIZED_EVENT = "caresync:unauthorized";

export type QueryParams = Record<
  string,
  string | number | boolean | null | undefined
>;

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data: T;
  demo?: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    demo?: boolean;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }

  /** The API could not be reached at all (offline / backend not running). */
  get isNetworkError(): boolean {
    return this.status === 0;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: QueryParams;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

/** Build the request URL (absolute on the server, same-origin `/api` in the
 *  browser) with query string for the given API path. */
export function buildUrl(path: string, query?: QueryParams): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const params = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  if (API_BASE.startsWith("/")) {
    return `${API_BASE}${normalized}${qs ? `?${qs}` : ""}`;
  }
  const url = new URL(`${API_BASE}${normalized}`);
  if (qs) url.search = qs;
  return url.toString();
}

function extractMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === "object") {
    const p = payload as Record<string, unknown>;
    if (typeof p.message === "string" && p.message.trim()) return p.message;
    if (typeof p.error === "string" && p.error.trim()) return p.error;
    if (Array.isArray(p.details) && p.details.length > 0) {
      return p.details
        .map((d) =>
          d && typeof d === "object" && "message" in d
            ? String((d as Record<string, unknown>).message)
            : String(d),
        )
        .join(", ");
    }
  }
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 404) return "The requested resource was not found.";
  if (status >= 500) return "The server encountered an error. Please try again.";
  return `Request failed (${status}).`;
}

/** Perform a JSON request against the CareSync backend. */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    query,
    signal,
    headers = {},
  } = options;

  const url = buildUrl(path, query);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: "include",
      signal,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the CareSync API. Please make sure the backend is running and try again.",
      0,
    );
  }

  let payload: unknown = null;
  const text = await response.text().catch(() => "");
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  // The BFF could not reach the backend at all — treat it like an offline
  // API so demo fallbacks and "backend not running" messaging engage.
  if (response.headers.get("x-caresync-network-error") === "1") {
    throw new ApiError(
      "Unable to reach the CareSync API. Please make sure the backend is running and try again.",
      0,
    );
  }

  if (!response.ok) {
    const error = new ApiError(
      extractMessage(payload, response.status),
      response.status,
      payload,
    );
    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }
    throw error;
  }

  return payload as T;
}

/** Convenience helpers: api.get<T>(path, options) … */
export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
