import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import ProofReviewer from "./_components/proof-reviewer";
import { getProofReview } from "@/lib/queries/portal";

export const metadata: Metadata = { title: "Review your proof" };

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ token: string; roundId: string }>;
}) {
  const { token, roundId } = await params;
  const data = await getProofReview(token, roundId);

  if (!data) notFound();

  // If the project is complete, send them to the portal home (shows the "Project Complete" screen)
  if (data.projectComplete) {
    redirect(`/portal/${token}`);
  }

  // If no files or pages exist yet, redirect back to entry
  const totalPages = data.round.files.flatMap((f) => f.pages).length;
  if (data.round.files.length === 0 || totalPages === 0) {
    redirect(`/portal/${token}/proof/${roundId}`);
  }

  return <ProofReviewer token={token} data={data} readOnly={data.alreadySubmitted || data.readOnly} isCollaborator={data.readOnly} previousFeedback={data.previousFeedback} />;
}
