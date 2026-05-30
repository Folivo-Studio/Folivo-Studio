import { eq, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { projects, clients, studioMembers, users, studios } from "@/lib/db/schema";
import { sendDeadlineReminderEmail } from "@/lib/email/send-deadline-reminder";
import {
  sendDeadlineOverdueClientEmail,
  sendDeadlineOverdueStudioEmail,
} from "@/lib/email/send-deadline-overdue";

export const runtime = "nodejs";

/**
 * Test endpoint — sends one of each deadline email using a real project's data.
 *
 * Usage:
 *   GET /api/cron/test-deadline-emails?secret=YOUR_SECRET&to=you@email.com
 *
 * Optional: &projectId=UUID   (uses the most recently updated project if omitted)
 * Optional: &type=reminder | overdue-client | overdue-studio   (defaults to all three)
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get("secret");

  if (!cronSecret || querySecret !== cronSecret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const to        = searchParams.get("to");
  const type      = searchParams.get("type") ?? "all";
  const projectId = searchParams.get("projectId");

  if (!to) {
    return Response.json({ error: "Missing ?to= parameter" }, { status: 400 });
  }

  // ── Load a real project ───────────────────────────────────────────────────
  const query = db
    .select({
      id:          projects.id,
      name:        projects.name,
      studioId:    projects.studioId,
      portalToken: projects.portalToken,
      clientName:  clients.fullName,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .orderBy(desc(projects.updatedAt))
    .limit(1);

  if (projectId) {
    query.where(eq(projects.id, projectId));
  }

  const [project] = await query;

  if (!project) {
    return Response.json({ error: "No project found" }, { status: 404 });
  }

  // ── Load studio owner ─────────────────────────────────────────────────────
  const [owner] = await db
    .select({ ownerEmail: users.email, studioName: studios.name })
    .from(studioMembers)
    .innerJoin(users,   eq(studioMembers.userId,   users.id))
    .innerJoin(studios, eq(studioMembers.studioId, studios.id))
    .where(eq(studioMembers.studioId, project.studioId))
    .limit(1);

  const studioName     = owner?.studioName ?? "Your Studio";
  const clientFirstName = project.clientName.split(" ")[0];
  const baseUrl        = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const portalUrl      = `${baseUrl}/portal/${project.portalToken}`;
  const projectUrl     = `${baseUrl}/projects/${project.id}`;
  const fakeDeadline   = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days from now
  const pastDeadline   = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000); // yesterday

  const sent: string[] = [];

  try {
    if (type === "all" || type === "reminder") {
      await sendDeadlineReminderEmail({
        to,
        clientName:    clientFirstName,
        studioName,
        projectName:   project.name,
        daysRemaining: 3,
        deadlineDate:  fakeDeadline,
        portalUrl,
      });
      sent.push("reminder");
    }

    if (type === "all" || type === "overdue-client") {
      await sendDeadlineOverdueClientEmail({
        to,
        clientName:   clientFirstName,
        studioName,
        projectName:  project.name,
        deadlineDate: pastDeadline,
        portalUrl,
      });
      sent.push("overdue-client");
    }

    if (type === "all" || type === "overdue-studio") {
      await sendDeadlineOverdueStudioEmail({
        to,
        studioName,
        projectName: project.name,
        clientName:  project.clientName,
        projectUrl,
      });
      sent.push("overdue-studio");
    }

    return Response.json({ ok: true, sent, to, project: project.name, studio: studioName });
  } catch (err) {
    console.error("[test-deadline-emails] Error:", err);
    return Response.json({ error: String(err) }, { status: 500 });
  }
}
