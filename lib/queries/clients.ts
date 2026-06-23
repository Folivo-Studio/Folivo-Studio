import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { clients, projects } from "@/lib/db/schema";

export type ClientProject = {
  id: string;
  name: string;
  status: string;
  portalToken: string;
};

export type ClientRow = {
  id: string;
  name: string;
  email: string;
  projectCount: number;
  projects: ClientProject[];
};

export async function getStudioClients(studioId: string): Promise<ClientRow[]> {
  const rows = await db
    .select({
      id: clients.id,
      name: clients.fullName,
      email: clients.email,
      projectId: projects.id,
      projectName: projects.name,
      projectStatus: projects.status,
      portalToken: projects.portalToken,
    })
    .from(clients)
    .leftJoin(projects, eq(projects.clientId, clients.id))
    .where(eq(clients.studioId, studioId))
    .orderBy(clients.fullName, projects.createdAt);

  // Group by client
  const map = new Map<string, ClientRow>();
  for (const row of rows) {
    if (!map.has(row.id)) {
      map.set(row.id, { id: row.id, name: row.name, email: row.email, projectCount: 0, projects: [] });
    }
    const client = map.get(row.id)!;
    if (row.projectId) {
      client.projects.push({
        id: row.projectId,
        name: row.projectName!,
        status: row.projectStatus!,
        portalToken: row.portalToken!,
      });
      client.projectCount++;
    }
  }

  return Array.from(map.values());
}
