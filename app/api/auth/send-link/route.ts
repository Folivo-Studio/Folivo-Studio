import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendMagicLink } from "@/lib/auth/magic-link";

const schema = z.object({
  email: z.string().email("Please enter a valid email address."),
  rememberMe: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 },
    );
  }

  try {
    await sendMagicLink(parsed.data.email, parsed.data.rememberMe);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[send-link]", err);
    return NextResponse.json(
      { error: "Failed to send link. Please try again." },
      { status: 500 },
    );
  }
}
