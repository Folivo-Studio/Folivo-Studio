import { eq, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { projects, clients, rounds, proofFiles, projectFiles } from "@/lib/db/schema";

export type StudioFileRow = {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string | null;
  fileSizeBytes: number | null;
  uploadedAt: string;
  projectId: string;
  projectName: string;
  clientName: string;
  // "proof" files come from rounds; "overview" files are project-level reference files
  kind: "proof" | "overview";
  roundNumber: number | null;
};

export async function getStudioFiles(studioId: string): Promise<StudioFileRow[]> {
  // ── Proof files (uploaded per round) ─────────────────────────────────────────
  const proofRows = await db
    .select({
      id:           proofFiles.id,
      fileName:     proofFiles.fileName,
      fileUrl:      proofFiles.fileUrl,
      mimeType:     proofFiles.mimeType,
      fileSizeBytes: proofFiles.fileSizeBytes,
      uploadedAt:   proofFiles.uploadedAt,
      projectId:    projects.id,
      projectName:  projects.name,
      clientName:   clients.fullName,
      roundNumber:  rounds.roundNumber,
    })
    .from(proofFiles)
    .innerJoin(rounds,   eq(proofFiles.roundId,   rounds.id))
    .innerJoin(projects, eq(rounds.projectId,     projects.id))
    .innerJoin(clients,  eq(projects.clientId,    clients.id))
    .where(eq(projects.studioId, studioId))
    .orderBy(desc(proofFiles.uploadedAt));

  // ── Overview / reference files (project-level) ────────────────────────────────
  const overviewRows = await db
    .select({
      id:           projectFiles.id,
      fileName:     projectFiles.fileName,
      fileUrl:      projectFiles.fileUrl,
      mimeType:     projectFiles.mimeType,
      fileSizeBytes: projectFiles.fileSizeBytes,
      uploadedAt:   projectFiles.uploadedAt,
      projectId:    projects.id,
      projectName:  projects.name,
      clientName:   clients.fullName,
    })
    .from(projectFiles)
    .innerJoin(projects, eq(projectFiles.projectId, projects.id))
    .innerJoin(clients,  eq(projects.clientId,      clients.id))
    .where(eq(projects.studioId, studioId))
    .orderBy(desc(projectFiles.uploadedAt));

  const proof: StudioFileRow[] = proofRows.map((r) => ({
    id:           r.id,
    fileName:     r.fileName,
    fileUrl:      r.fileUrl,
    mimeType:     r.mimeType,
    fileSizeBytes: r.fileSizeBytes,
    uploadedAt:   r.uploadedAt.toISOString(),
    projectId:    r.projectId,
    projectName:  r.projectName,
    clientName:   r.clientName,
    kind:         "proof",
    roundNumber:  r.roundNumber,
  }));

  const overview: StudioFileRow[] = overviewRows.map((r) => ({
    id:           r.id,
    fileName:     r.fileName,
    fileUrl:      r.fileUrl,
    mimeType:     r.mimeType,
    fileSizeBytes: r.fileSizeBytes,
    uploadedAt:   r.uploadedAt.toISOString(),
    projectId:    r.projectId,
    projectName:  r.projectName,
    clientName:   r.clientName,
    kind:         "overview",
    roundNumber:  null,
  }));

  // Merge and sort by upload date descending
  return [...proof, ...overview].sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
  );
}
