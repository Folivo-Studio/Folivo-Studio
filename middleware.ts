import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "folivo_session";

// Routes that don't require authentication
const PUBLIC_PATHS = [
  "/auth/login",
  "/auth/verify",
  "/auth/check-email",
  "/api/auth/send-link",
  "/api/auth/verify",
  "/api/health",  // infrastructure health check (fly.io, uptime monitors)
  "/api/cron",    // cron jobs — auth handled via CRON_SECRET
  "/portal", // client portal — auth handled separately via portal token
];

function getSecret(): Uint8Array {
  return new TextEncoder().encode(process.env.SESSION_SECRET ?? "");
}

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p));
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (isPublic(pathname)) return NextResponse.next();

  const jwt = req.cookies.get(SESSION_COOKIE)?.value;

  if (!jwt) {
    return NextResponse.redirect(new URL("/auth/login", req.url));
  }

  try {
    await jwtVerify(jwt, getSecret());
    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(new URL("/auth/login", req.url));
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
