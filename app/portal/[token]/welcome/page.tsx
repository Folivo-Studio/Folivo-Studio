import { notFound } from "next/navigation";
import type { Metadata } from "next";
import WelcomeScreen from "./_components/welcome-screen";
import { getPortalWelcomeData } from "@/lib/queries/portal";

export const metadata: Metadata = { title: "Welcome to your portal" };

export default async function WelcomePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const data = await getPortalWelcomeData(token);
  if (!data) notFound();

  return (
    <WelcomeScreen
      token={token}
      studio={{ ...data.studio, tagline: data.studio.tagline ?? "" }}
    />
  );
}
