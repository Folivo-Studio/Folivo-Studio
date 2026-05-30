"use server";

import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { studios, users, studioMembers, magicLinks } from "@/lib/db/schema";
import { requireSession } from "@/lib/auth/session";
import { sendTeamInviteEmail } from "@/lib/email/send-team-invite";
import { createHash, randomBytes } from "crypto";
import { isNull } from "drizzle-orm";

// ─── Brand ────────────────────────────────────────────────────────────────────

export type BrandColor = { id: string; label: string; hex: string };
export type ContactMethod = { id: string; type: string; value: string };

export async function getStudioBrand(): Promise<{
  name: string;
  tagline: string | null;
  logoUrl: string | null;
  brandColors: BrandColor[];
  contactMethods: ContactMethod[];
}> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const [studio] = await db
    .select({
      name: studios.name,
      tagline: studios.tagline,
      logoUrl: studios.logoUrl,
      brandColors: studios.brandColors,
      contactMethods: studios.contactMethods,
    })
    .from(studios)
    .where(eq(studios.id, session.studioId))
    .limit(1);

  if (!studio) throw new Error("Studio not found");

  const colors = (Array.isArray(studio.brandColors) ? studio.brandColors : []) as BrandColor[];
  const contacts = (Array.isArray(studio.contactMethods) ? studio.contactMethods : []) as ContactMethod[];

  return {
    name: studio.name,
    tagline: studio.tagline,
    logoUrl: studio.logoUrl,
    brandColors: colors,
    contactMethods: contacts,
  };
}

export async function saveStudioBrand(input: {
  name: string;
  tagline: string;
  logoUrl: string | null;
  brandColors: BrandColor[];
  contactMethods: ContactMethod[];
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  await db
    .update(studios)
    .set({
      name: input.name.trim(),
      tagline: input.tagline.trim() || null,
      logoUrl: input.logoUrl,
      brandColors: input.brandColors,
      contactMethods: input.contactMethods,
      updatedAt: new Date(),
    })
    .where(eq(studios.id, session.studioId));

  revalidatePath("/settings/brand");
  revalidatePath("/dashboard");
}

// ─── Account ──────────────────────────────────────────────────────────────────

export async function getAccountData(): Promise<{
  fullName: string | null;
  email: string;
}> {
  const session = await requireSession();

  const [user] = await db
    .select({ fullName: users.fullName, email: users.email })
    .from(users)
    .where(eq(users.id, session.id))
    .limit(1);

  if (!user) throw new Error("User not found");
  return { fullName: user.fullName, email: user.email };
}

export async function saveAccountData(input: {
  fullName: string;
}): Promise<void> {
  const session = await requireSession();

  await db
    .update(users)
    .set({ fullName: input.fullName.trim() || null, updatedAt: new Date() })
    .where(eq(users.id, session.id));

  revalidatePath("/settings/account");
  revalidatePath("/dashboard");
}

// ─── Team ─────────────────────────────────────────────────────────────────────

export type TeamMemberData = {
  id: string;
  userId: string;
  name: string | null;
  email: string;
  role: "owner" | "admin" | "member";
  status: "active" | "invited";
  isCurrentUser: boolean;
};

export async function getTeamMembers(): Promise<TeamMemberData[]> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const rows = await db
    .select({
      id: studioMembers.id,
      userId: studioMembers.userId,
      fullName: users.fullName,
      email: users.email,
      role: studioMembers.role,
      acceptedAt: studioMembers.acceptedAt,
    })
    .from(studioMembers)
    .innerJoin(users, eq(studioMembers.userId, users.id))
    .where(eq(studioMembers.studioId, session.studioId));

  // Owner always first, then alphabetical
  return rows
    .sort((a, b) => {
      if (a.role === "owner") return -1;
      if (b.role === "owner") return 1;
      return (a.fullName ?? a.email).localeCompare(b.fullName ?? b.email);
    })
    .map((r) => ({
      id: r.id,
      userId: r.userId,
      name: r.fullName,
      email: r.email,
      role: r.role,
      status: r.acceptedAt ? "active" : "invited",
      isCurrentUser: r.userId === session.id,
    }));
}

export async function updateMemberRole(input: {
  memberId: string;
  role: "admin" | "member";
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const [member] = await db
    .select({ role: studioMembers.role })
    .from(studioMembers)
    .where(
      and(
        eq(studioMembers.id, input.memberId),
        eq(studioMembers.studioId, session.studioId),
      ),
    )
    .limit(1);

  if (!member) throw new Error("Member not found");
  if (member.role === "owner") throw new Error("Cannot change owner role");

  await db
    .update(studioMembers)
    .set({ role: input.role })
    .where(eq(studioMembers.id, input.memberId));

  revalidatePath("/settings/team");
}

export async function updateMemberName(input: {
  userId: string;
  name: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin" && session.id !== input.userId) {
    throw new Error("Unauthorized");
  }

  // Verify the user is actually a member of this studio
  const [member] = await db
    .select({ id: studioMembers.id })
    .from(studioMembers)
    .where(
      and(
        eq(studioMembers.studioId, session.studioId),
        eq(studioMembers.userId, input.userId),
      ),
    )
    .limit(1);

  if (!member) throw new Error("Member not found");

  await db
    .update(users)
    .set({ fullName: input.name.trim() || null, updatedAt: new Date() })
    .where(eq(users.id, input.userId));

  revalidatePath("/settings/team");
}

export async function removeMember(input: {
  memberId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const [member] = await db
    .select({ role: studioMembers.role, userId: studioMembers.userId })
    .from(studioMembers)
    .where(
      and(
        eq(studioMembers.id, input.memberId),
        eq(studioMembers.studioId, session.studioId),
      ),
    )
    .limit(1);

  if (!member) throw new Error("Member not found");
  if (member.role === "owner") throw new Error("Cannot remove the owner");
  if (member.userId === session.id) throw new Error("Cannot remove yourself");

  await db.delete(studioMembers).where(eq(studioMembers.id, input.memberId));
  revalidatePath("/settings/team");
}

export async function inviteMember(input: {
  email: string;
  name?: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const email = input.email.toLowerCase().trim();
  const fullName = input.name?.trim() || null;

  // Find or create user record
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let userId: string;
  if (existing.length > 0) {
    userId = existing[0].id;
    // Update name if provided and not already set
    if (fullName) {
      await db
        .update(users)
        .set({ fullName, updatedAt: new Date() })
        .where(eq(users.id, userId));
    }
  } else {
    const [newUser] = await db
      .insert(users)
      .values({ email, ...(fullName ? { fullName } : {}) })
      .returning({ id: users.id });
    userId = newUser.id;
  }

  // Check if already a member of this studio
  const [alreadyMember] = await db
    .select({ id: studioMembers.id })
    .from(studioMembers)
    .where(
      and(
        eq(studioMembers.studioId, session.studioId),
        eq(studioMembers.userId, userId),
      ),
    )
    .limit(1);

  if (alreadyMember) throw new Error("This person is already on your team.");

  // Add as member (acceptedAt stays null until they sign in)
  await db.insert(studioMembers).values({
    studioId: session.studioId,
    userId,
    role: "member",
  });

  // Look up studio name and inviter name for the email
  const [studioRow] = await db
    .select({ name: studios.name })
    .from(studios)
    .where(eq(studios.id, session.studioId))
    .limit(1);

  const [inviterRow] = await db
    .select({ fullName: users.fullName, email: users.email })
    .from(users)
    .where(eq(users.id, session.id))
    .limit(1);

  // Build a magic link that lands them on the dashboard after sign-in
  const rawToken = randomBytes(32).toString("hex");
  const hashedToken = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await db
    .update(magicLinks)
    .set({ usedAt: new Date() })
    .where(and(eq(magicLinks.email, email), isNull(magicLinks.usedAt)));

  await db.insert(magicLinks).values({ email, token: hashedToken, expiresAt });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const magicLinkUrl = `${appUrl}/api/auth/verify/${rawToken}?remember=1&redirect=${encodeURIComponent("/dashboard")}`;

  await sendTeamInviteEmail({
    to: email,
    studioName: studioRow?.name ?? "Your studio",
    invitedByName: inviterRow?.fullName ?? inviterRow?.email ?? "A team member",
    magicLinkUrl,
  });

  revalidatePath("/settings/team");
}
