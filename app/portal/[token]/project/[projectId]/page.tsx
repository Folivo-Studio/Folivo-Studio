import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PastProjectDetail from "./_components/past-project-detail";
import { getPastProjectDetail } from "@/lib/queries/portal";

export const metadata: Metadata = { title: "Project overview" };

export default async function PastProjectPage({
  params,
}: {
  params: Promise<{ token: string; projectId: string }>;
}) {
  const { token, projectId } = await params;

  const data = await getPastProjectDetail(token, projectId);
  if (!data) notFound();

  return <PastProjectDetail token={token} data={data} />;
}
