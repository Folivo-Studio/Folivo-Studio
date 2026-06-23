"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { clients, projects, rounds, projectFiles } from "@/lib/db/schema";
import { logActivity } from "@/lib/db/log-activity";
import type { ClientRow } from "@/lib/queries/clients";

export async function createClient(input: {
  fullName: string;
  email: string;
  company?: string;
}): Promise<ClientRow> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio found");

  const [row] = await db
    .insert(clients)
    .values({
      studioId: session.studioId,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      company: input.company?.trim() || null,
    })
    .returning({
      id: clients.id,
      name: clients.fullName,
      email: clients.email,
    });

  return { ...row, projectCount: 0, projects: [] };
}

export async function createProject(input: {
  clientId: string;
  templateId: string | null;
  name: string;
  maxRounds: number | null;
  deadline: string | null;
}): Promise<{ projectId: string }> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio found");

  const portalToken = randomBytes(16).toString("hex");

  const [project] = await db
    .insert(projects)
    .values({
      studioId: session.studioId,
      clientId: input.clientId,
      templateId: input.templateId,
      name: input.name.trim(),
      maxRounds: input.maxRounds,
      deadline: input.deadline ? new Date(input.deadline) : null,
      portalToken,
    })
    .returning({ id: projects.id });

  // Create round 1 in draft status — studio uploads proof before sending to client
  await db.insert(rounds).values({
    projectId: project.id,
    roundNumber: 1,
    status: "draft",
    deadline: input.deadline ? new Date(input.deadline) : null,
  });

  await logActivity({
    studioId:  session.studioId,
    projectId: project.id,
    userId:    session.id,
    action:    "project.created",
  });

  return { projectId: project.id };
}

export async function addProjectFile(input: {
  projectId: string;
  fileUrl: string;
  fileName: string;
  fileSizeBytes?: number;
  mimeType?: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio found");

  await db.insert(projectFiles).values({
    projectId: input.projectId,
    fileName: input.fileName,
    fileUrl: input.fileUrl,
    fileSizeBytes: input.fileSizeBytes ?? null,
    mimeType: input.mimeType ?? null,
  });

  revalidatePath(`/projects/${input.projectId}`);
}
