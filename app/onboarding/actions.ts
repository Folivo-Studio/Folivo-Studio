"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { studios, studioMembers, templates as templatesTable, users } from "@/lib/db/schema";
import { requireSession } from "@/lib/auth/session";
import { generateStudioSlug } from "@/lib/utils";
import { nanoid } from "nanoid";
import { createMagicLinkUrl } from "@/lib/auth/magic-link";
import { sendTeamInviteEmail } from "@/lib/email/send-team-invite";

type BrandColor  = { label: string; hex: string };
type TemplateIn  = { emoji: string; name: string; revisionRounds: number | null; deadlineDays: number | null };
type MemberIn    = { fullName: string; email: string; role: "owner" | "admin" | "member" };

// ─── Step 1: create or update studio ─────────────────────────────────────────

export async function saveStep1(data: {
  studioName: string;
  logoUrl: string | null;
  brandColors: BrandColor[];
}): Promise<{ studioId: string; studioSlug: string }> {
  const session = await requireSession();

  // Reuse existing studio if this user already has one
  const [existing] = await db
    .select({ studioId: studioMembers.studioId, slug: studios.slug })
    .from(studioMembers)
    .innerJoin(studios, eq(studios.id, studioMembers.studioId))
    .where(eq(studioMembers.userId, session.id))
    .limit(1);

  if (existing) {
    await db
      .update(studios)
      .set({ name: data.studioName, logoUrl: data.logoUrl, brandColors: data.brandColors, updatedAt: new Date() })
      .where(eq(studios.id, existing.studioId));
    return { studioId: existing.studioId, studioSlug: existing.slug };
  }

  const slug = `${generateStudioSlug(data.studioName) || "studio"}-${nanoid(6)}`;
  const [studio] = await db
    .insert(studios)
    .values({ name: data.studioName, slug, logoUrl: data.logoUrl, brandColors: data.brandColors })
    .returning({ id: studios.id, slug: studios.slug });

  await db.insert(studioMembers).values({
    studioId: studio.id,
    userId: session.id,
    role: "owner",
    acceptedAt: new Date(),
  });

  return { studioId: studio.id, studioSlug: studio.slug };
}

// ─── Step 2: replace templates ────────────────────────────────────────────────

export async function saveStep2(studioId: string, templates: TemplateIn[]): Promise<void> {
  await requireSession();
  await db.delete(templatesTable).where(eq(templatesTable.studioId, studioId));
  if (templates.length > 0) {
    await db.insert(templatesTable).values(
      templates.map((t, i) => ({
        studioId,
        emoji: t.emoji || "📁",
        name: t.name.trim() || "Untitled template",
        revisionRounds: t.revisionRounds,
        deadlineDays: t.deadlineDays,
        sortOrder: i,
      })),
    );
  }
}

// ─── Step 3: invite team members ─────────────────────────────────────────────

export async function saveStep3(studioId: string, members: MemberIn[]): Promise<void> {
  const session = await requireSession();

  // Fetch studio name + inviter name for email copy
  const [studioRow] = await db
    .select({ name: studios.name })
    .from(studios)
    .where(eq(studios.id, studioId))
    .limit(1);

  const [inviterRow] = await db
    .select({ fullName: users.fullName, email: users.email })
    .from(users)
    .where(eq(users.id, session.id))
    .limit(1);

  const studioName = studioRow?.name ?? "Your studio";
  const invitedByName = inviterRow?.fullName ?? inviterRow?.email ?? "A team member";

  for (const member of members) {
    const email = member.email.toLowerCase().trim();
    if (!email) continue;

    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    let userId: string;
    if (existingUser) {
      userId = existingUser.id;
    } else {
      const [newUser] = await db
        .insert(users)
        .values({ email, fullName: member.fullName })
        .returning({ id: users.id });
      userId = newUser.id;
    }

    await db
      .insert(studioMembers)
      .values({ studioId, userId, role: member.role })
      .onConflictDoNothing();

    // Send magic-link invite email (non-blocking — don't fail onboarding if email fails)
    try {
      const magicLinkUrl = await createMagicLinkUrl(email);
      await sendTeamInviteEmail({ to: email, studioName, invitedByName, magicLinkUrl });
    } catch (e) {
      console.error(`Failed to send team invite to ${email}:`, e);
    }
  }
}

// ─── Step 4: complete onboarding ─────────────────────────────────────────────

export async function completeOnboarding(studioId: string): Promise<void> {
  await requireSession();
  await db
    .update(studios)
    .set({ onboardingComplete: true, updatedAt: new Date() })
    .where(eq(studios.id, studioId));
  redirect("/dashboard");
}

// ─── Skip: create minimal studio and go straight to dashboard ────────────────

export async function skipOnboarding(): Promise<void> {
  const session = await requireSession();

  if (session.studioId) {
    await db
      .update(studios)
      .set({ onboardingComplete: true, updatedAt: new Date() })
      .where(eq(studios.id, session.studioId));
  } else {
    const emailUsername = session.email.split("@")[0];
    const studioName =
      emailUsername.charAt(0).toUpperCase() + emailUsername.slice(1) + " Studio";
    const slug = `${generateStudioSlug(studioName)}-${nanoid(6)}`;

    const [studio] = await db
      .insert(studios)
      .values({ name: studioName, slug, onboardingComplete: true })
      .returning({ id: studios.id });

    await db.insert(studioMembers).values({
      studioId: studio.id,
      userId: session.id,
      role: "owner",
      acceptedAt: new Date(),
    });
  }

  redirect("/dashboard");
}
