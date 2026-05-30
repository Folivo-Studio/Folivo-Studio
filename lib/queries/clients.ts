import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { clients, projects } from "@/lib/db/schema";

export type ClientRow = {
  id: string;
  name: string;
  email: string;
  projectCount: number;
};

export async function getStudioClients(studioId: string): Promise<ClientRow[]> {
  const rows = await db
    .select({
      id: clients.id,
      name: clients.fullName,
      email: clients.email,
      projectCount: sql<number>`cast(count(${projects.id}) as int)`,
    })
    .from(clients)
    .leftJoin(projects, eq(projects.clientId, clients.id))
    .where(eq(clients.studioId, studioId))
    .groupBy(clients.id)
    .orderBy(clients.fullName);

  return rows;
}
