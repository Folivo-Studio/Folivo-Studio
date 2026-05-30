import { NextRequest, NextResponse } from "next/server";
import { verifyMagicLink } from "@/lib/auth/magic-link";
import { setSessionCookie } from "@/lib/auth/session";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  if (!token) {
    return NextResponse.redirect(
      new URL(`/auth/login?error=${encodeURIComponent("This link is invalid. Please request a new one.")}`, req.url),
    );
  }

  const { searchParams } = req.nextUrl;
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

  // Honor redirect param if it's a safe internal path, otherwise go to dashboard
  const safePath =
    redirect && redirect.startsWith("/") && !redirect.startsWith("//")
      ? redirect
      : "/dashboard";

  return NextResponse.redirect(new URL(safePath, req.url));
}
