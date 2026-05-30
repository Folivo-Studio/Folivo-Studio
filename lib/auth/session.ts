import { randomBytes } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq, gt, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { sessions, users, studioMembers, studios } from "@/lib/db/schema";

const SESSION_COOKIE = "folivo_session";
const SESSION_EXPIRY_DAYS = 30;

function getSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return new TextEncoder().encode(secret);
}

export async function createSession(userId: string, expiryDays = SESSION_EXPIRY_DAYS): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(
    Date.now() + expiryDays * 24 * 60 * 60 * 1000,
  );

  await db.insert(sessions).values({ userId, token, expiresAt });

  const jwt = await new SignJWT({ sessionToken: token })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${expiryDays}d`)
    .setIssuedAt()
    .sign(getSecret());

  return jwt;
}

export async function setSessionCookie(jwt: string, expiryDays = SESSION_EXPIRY_DAYS): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: expiryDays * 24 * 60 * 60,
    path: "/",
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export type SessionUser = {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  studioId: string | null;
  studioSlug: string | null;
  role: "owner" | "admin" | "member" | null;
};

export async function getSession(): Promise<SessionUser | null> {

  const cookieStore = await cookies();
  const jwt = cookieStore.get(SESSION_COOKIE)?.value;
  if (!jwt) return null;

  let sessionToken: string;
  try {
    const { payload } = await jwtVerify(jwt, getSecret());
    sessionToken = payload.sessionToken as string;
  } catch {
    return null;
  }

  const now = new Date();

  const [row] = await db
    .select({
      userId: sessions.userId,
      email: users.email,
      fullName: users.fullName,
      avatarUrl: users.avatarUrl,
      studioId: studioMembers.studioId,
      studioSlug: studios.slug,
      role: studioMembers.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .leftJoin(studioMembers, eq(studioMembers.userId, users.id))
    .leftJoin(studios, eq(studios.id, studioMembers.studioId))
    .where(and(eq(sessions.token, sessionToken), gt(sessions.expiresAt, now)))
    .limit(1);

  if (!row) return null;

  return {
    id: row.userId,
    email: row.email,
    fullName: row.fullName,
    avatarUrl: row.avatarUrl,
    studioId: row.studioId ?? null,
    studioSlug: row.studioSlug ?? null,
    role: row.role ?? null,
  };
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthenticated");
  }
  return session;
}
