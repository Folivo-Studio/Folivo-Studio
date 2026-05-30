import { eq, and, isNotNull, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { projects, clients, studioMembers, users, studios } from "@/lib/db/schema";
import { workingDaysUntil } from "@/lib/utils/working-days";
import { sendDeadlineReminderEmail } from "@/lib/email/send-deadline-reminder";
import {
  sendDeadlineOverdueClientEmail,
  sendDeadlineOverdueStudioEmail,
} from "@/lib/email/send-deadline-overdue";

export const runtime = "nodejs";
// Allow up to 60 seconds for the cron to process all projects
export const maxDuration = 60;

export async function GET(request: Request) {
  // ── Auth ──────────────────────────────────────────────────────────────────
  const cronSecret  = process.env.CRON_SECRET;
  const authHeader  = request.headers.get("authorization");
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get("secret");

  const isVercelCron = cronSecret && authHeader === `Bearer ${cronSecret}`;
  const isManualTest = cronSecret && querySecret === cronSecret;

  if (!isVercelCron && !isManualTest) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Query all active/awaiting-feedback projects with a deadline ───────────
  const projectRows = await db
    .select({
      id:                      projects.id,
      name:                    projects.name,
      studioId:                projects.studioId,
      portalToken:             projects.portalToken,
      deadline:                projects.deadline,
      deadlineRemindersSent:   projects.deadlineRemindersSent,
      overdueNotifiedAt:       projects.overdueNotifiedAt,
      clientName:              clients.fullName,
      clientEmail:             clients.email,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(
      and(
        isNotNull(projects.deadline),
        or(
          eq(projects.status, "active"),
          eq(projects.status, "awaiting_feedback"),
        ),
      )
    );

  if (projectRows.length === 0) {
    return Response.json({ ok: true, message: "No projects with deadlines found.", results: {} });
  }

  // ── Batch-load studio owner emails ────────────────────────────────────────
  const uniqueStudioIds = [...new Set(projectRows.map((p) => p.studioId))];

  const ownerRows = await db
    .select({
      studioId:   studioMembers.studioId,
      ownerEmail: users.email,
      studioName: studios.name,
    })
    .from(studioMembers)
    .innerJoin(users,   eq(studioMembers.userId,   users.id))
    .innerJoin(studios, eq(studioMembers.studioId, studios.id))
    .where(
      and(
        eq(studioMembers.role, "owner"),
        or(...uniqueStudioIds.map((id) => eq(studioMembers.studioId, id))),
      )
    );

  const ownerMap = new Map(ownerRows.map((r) => [r.studioId, r]));

  // ── Process each project ──────────────────────────────────────────────────
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const now     = new Date();

  const results = { reminded: 0, frozen: 0, skipped: 0, errors: 0 };

  for (const project of projectRows) {
    const deadline = project.deadline!;
    const days     = workingDaysUntil(deadline);
    const owner    = ownerMap.get(project.studioId);
    const studioName = owner?.studioName ?? "Your Studio";
    const portalUrl  = `${baseUrl}/portal/${project.portalToken}`;
    const projectUrl = `${baseUrl}/projects/${project.id}`;
    const clientFirstName = project.clientName.split(" ")[0];

    try {
      // ── Auto-freeze if overdue ───────────────────────────────────────────
      if (days < 0 && !project.overdueNotifiedAt) {
        await db
          .update(projects)
          .set({
            status:            "frozen",
            frozenAt:          now,
            overdueNotifiedAt: now,
            updatedAt:         now,
          })
          .where(eq(projects.id, project.id));

        await sendDeadlineOverdueClientEmail({
          to:           project.clientEmail,
          clientName:   clientFirstName,
          studioName,
          projectName:  project.name,
          deadlineDate: deadline,
          portalUrl,
        });

        if (owner?.ownerEmail) {
          await sendDeadlineOverdueStudioEmail({
            to:         owner.ownerEmail,
            studioName,
            projectName: project.name,
            clientName:  project.clientName,
            projectUrl,
          });
        }

        results.frozen++;

      // ── Send reminder if in the 5-day window ────────────────────────────
      } else if (days >= 1 && days <= 5) {
        const alreadySent = project.deadlineRemindersSent ?? [];

        if (!alreadySent.includes(days)) {
          await sendDeadlineReminderEmail({
            to:            project.clientEmail,
            clientName:    clientFirstName,
            studioName,
            projectName:   project.name,
            daysRemaining: days,
            deadlineDate:  deadline,
            portalUrl,
          });

          await db
            .update(projects)
            .set({
              deadlineRemindersSent: [...alreadySent, days],
              updatedAt: now,
            })
            .where(eq(projects.id, project.id));

          results.reminded++;
        } else {
          results.skipped++;
        }
      } else {
        results.skipped++;
      }
    } catch (err) {
      console.error(`[deadline-reminders] Error processing project ${project.id}:`, err);
      results.errors++;
    }
  }

  console.log("[deadline-reminders] Done:", results);
  return Response.json({ ok: true, results });
}
