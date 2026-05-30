import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import ProofEntryScreen from "./_components/proof-entry-screen";
import { getProofEntry } from "@/lib/queries/portal";

export const metadata: Metadata = { title: "Your proof is ready" };

export default async function ProofEntryPage({
  params,
}: {
  params: Promise<{ token: string; roundId: string }>;
}) {
  const { token, roundId } = await params;
  const data = await getProofEntry(token, roundId);

  if (!data) notFound();

  // If the project is complete, send them to the portal home (shows the "Project Complete" screen)
  if (data.projectComplete) {
    redirect(`/portal/${token}`);
  }

  // If the client already submitted, take them straight to the confirmation screen
  // (skip this redirect for collaborators — they never submitted)
  if (data.alreadySubmitted && !data.readOnly) {
    redirect(`/portal/${token}/proof/${roundId}/submitted`);
  }

  return <ProofEntryScreen token={token} data={data} readOnly={data.readOnly} />;
}
