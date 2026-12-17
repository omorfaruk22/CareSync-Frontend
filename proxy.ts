import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic route protection for private areas (Next.js 16 Proxy).
 *
 * This only checks whether the browser carries *any* session cookie at all so
 * anonymous visitors are bounced to /login without flashing the dashboard
 * shell. The authoritative check happens in the dashboard layout, which
 * restores the session from GET /auth/me and enforces the user's role.
 */
export function proxy(request: NextRequest) {
  const hasSessionCookie = request.cookies.size > 0;

  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", request.nextUrl);
    const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    if (next && next !== "/") {
      loginUrl.searchParams.set("next", next);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/profile"],
};
