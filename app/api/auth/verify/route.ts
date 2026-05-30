import { NextRequest, NextResponse } from "next/server";
import { verifyMagicLink } from "@/lib/auth/magic-link";
import { setSessionCookie } from "@/lib/auth/session";

// Legacy route — new links use /api/auth/verify/[token]
// Kept for backward compat with old links still in inboxes
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const token = searchParams.get("token");

  if (token) {
    const remember = searchParams.get("remember");
    const redirect = searchParams.get("redirect");
    const result = await verifyMagicLink(token);

    if ("error" in result) {
      return NextResponse.redirect(
        new URL(`/auth/login?error=${encodeURIComponent(result.error)}`, req.url),
      );
    }

    const expiryDays = remember === "1" ? 30 : 1;
    await setSessionCookie(result.sessionToken, expiryDays);

    const safePath =
      redirect && redirect.startsWith("/") && !redirect.startsWith("//")
        ? redirect
        : "/dashboard";

    return NextResponse.redirect(new URL(safePath, req.url));
  }

  return NextResponse.redirect(
    new URL(`/auth/login?error=${encodeURIComponent("This link is invalid. Please request a new one.")}`, req.url),
  );
}
