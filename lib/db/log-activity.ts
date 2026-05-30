import { db } from "@/lib/db";
import { activityLog } from "@/lib/db/schema";

interface LogActivityInput {
  studioId: string;
  projectId?: string;
  roundId?: string;
  userId?: string;
  clientId?: string;
  action: string;
  metadata?: Record<string, unknown>;
}

/**
 * Fire-and-forget activity log insert. Never throws — a logging failure
 * should never break the parent action.
 */
export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    await db.insert(activityLog).values({
      studioId:  input.studioId,
      projectId: input.projectId  ?? null,
      roundId:   input.roundId   ?? null,
      userId:    input.userId    ?? null,
      clientId:  input.clientId  ?? null,
      action:    input.action,
      metadata:  input.metadata  ?? null,
    });
  } catch (err) {
    console.error("[logActivity] failed:", err);
  }
}
