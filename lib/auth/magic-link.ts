import { createHash, randomBytes } from "crypto";
import { eq, and, gt, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { magicLinks, users, studioMembers } from "@/lib/db/schema";
import { sendMagicLinkEmail } from "@/lib/email/send-magic-link";
import { createSession } from "./session";

const TOKEN_EXPIRY_MINUTES = 60 * 24; // 24 hours

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Creates a magic-link token in the DB and returns the raw verify URL —
 * without sending any email. Use this when you want to embed the link in a
 * custom transactional email (e.g. team invite).
 */
export async function createMagicLinkUrl(email: string): Promise<string> {
  const rawToken = randomBytes(32).toString("hex");
  const hashedToken = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_MINUTES * 60 * 1000);

  // Invalidate any existing unused tokens for this email
  await db
    .update(magicLinks)
    .set({ usedAt: new Date() })
    .where(and(eq(magicLinks.email, email.toLowerCase()), isNull(magicLinks.usedAt)));

  await db.insert(magicLinks).values({
    email: email.toLowerCase(),
    token: hashedToken,
    expiresAt,
  });

  return `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/verify/${rawToken}?remember=1`;
}

export async function sendMagicLink(email: string, rememberMe = true): Promise<void> {
  const rawToken = randomBytes(32).toString("hex");
  const hashedToken = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_MINUTES * 60 * 1000);

  // Invalidate any existing unused tokens for this email
  await db
    .update(magicLinks)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(magicLinks.email, email.toLowerCase()),
        isNull(magicLinks.usedAt),
      ),
    );

  await db.insert(magicLinks).values({
    email: email.toLowerCase(),
    token: hashedToken,
    expiresAt,
  });

  // Token in the path — more robust against email client link tracking
  const magicUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/verify/${rawToken}?remember=${rememberMe ? "1" : "0"}`;

  await sendMagicLinkEmail({ to: email, magicUrl });
}

export async function verifyMagicLink(
  rawToken: string,
): Promise<{ sessionToken: string } | { error: string }> {
  const hashedToken = hashToken(rawToken);
  const now = new Date();

  // Look up by token only — email is stored in the magicLinks row
  const [link] = await db
    .select()
    .from(magicLinks)
    .where(
      and(
        eq(magicLinks.token, hashedToken),
        isNull(magicLinks.usedAt),
        gt(magicLinks.expiresAt, now),
      ),
    )
    .limit(1);

  if (!link) {
    return { error: "This link has expired or has already been used. Enter your email below to get a new one." };
  }

  const email = link.email;

  // Mark token as used
  await db
    .update(magicLinks)
    .set({ usedAt: now })
    .where(eq(magicLinks.id, link.id));

  // Upsert user
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let userId: string;

  if (existing.length > 0) {
    userId = existing[0].id;
  } else {
    const [newUser] = await db
      .insert(users)
      .values({ email })
      .returning({ id: users.id });
    userId = newUser.id;
  }

  // Stamp acceptedAt on any studio memberships that haven't been accepted yet
  await db
    .update(studioMembers)
    .set({ acceptedAt: now })
    .where(and(eq(studioMembers.userId, userId), isNull(studioMembers.acceptedAt)));

  const sessionToken = await createSession(userId);
  return { sessionToken };
}
