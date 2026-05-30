import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SubmittedScreen from "./_components/submitted-screen";
import { getSubmittedFeedback } from "@/lib/queries/portal";

export const metadata: Metadata = { title: "Feedback submitted" };

export default async function SubmittedPage({
  params,
}: {
  params: Promise<{ token: string; roundId: string }>;
}) {
  const { token, roundId } = await params;
  const data = await getSubmittedFeedback(token, roundId);

  if (!data) notFound();

  return <SubmittedScreen token={token} roundId={roundId} data={data} />;
}
