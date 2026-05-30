import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { templates } from "@/lib/db/schema";

export type TemplateRow = {
  id: string;
  name: string;
  emoji: string;
  defaultRounds: number | null;
  deadlineDays: number | null;
};

export async function getStudioTemplates(studioId: string): Promise<TemplateRow[]> {
  const rows = await db
    .select({
      id: templates.id,
      name: templates.name,
      emoji: templates.emoji,
      defaultRounds: templates.revisionRounds,
      deadlineDays: templates.deadlineDays,
    })
    .from(templates)
    .where(eq(templates.studioId, studioId))
    .orderBy(asc(templates.sortOrder), asc(templates.createdAt));

  return rows;
}
