import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { studios } from "@/lib/db/schema";
import type { Metadata } from "next";
import OnboardingShell from "./_components/onboarding-shell";

export const metadata: Metadata = { title: "Set up your studio" };

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  if (session.studioId) {
    const [studio] = await db
      .select({ onboardingComplete: studios.onboardingComplete })
      .from(studios)
      .where(eq(studios.id, session.studioId))
      .limit(1);
    if (studio?.onboardingComplete) redirect("/dashboard");
  }

  return (
    <OnboardingShell
      userEmail={session.email}
      userFullName={session.fullName ?? ""}
    />
  );
}
