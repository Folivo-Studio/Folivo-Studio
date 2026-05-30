import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  uuid,
  pgEnum,
  index,
  uniqueIndex,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const studioMemberRoleEnum = pgEnum("studio_member_role", [
  "owner",
  "admin",
  "member",
]);

export const projectStatusEnum = pgEnum("project_status", [
  "active",
  "awaiting_feedback",
  "frozen",
  "complete",
]);

export const roundStatusEnum = pgEnum("round_status", [
  "draft",          // proof uploaded, not yet sent
  "sent",           // client notified, waiting for feedback
  "feedback_due",   // deadline passed, no submission yet
  "feedback_in",    // client submitted feedback
  "complete",       // studio acknowledged, round closed
]);

export const pageFeedbackDecisionEnum = pgEnum("page_feedback_decision", [
  "approved",
  "changes_requested",
]);

export const planEnum = pgEnum("plan", ["solo", "studio", "agency"]);

// ─── Studios ──────────────────────────────────────────────────────────────────

export const studios = pgTable("studios", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  logoUrl: text("logo_url"),
  tagline: text("tagline"),
  brandColors: jsonb("brand_colors").$type<
    { label: string; hex: string }[]
  >().default([]),
  contactMethods: jsonb("contact_methods").$type<
    { id: string; type: string; value: string }[]
  >().default([]),
  plan: planEnum("plan").notNull().default("solo"),
  onboardingComplete: boolean("onboarding_complete").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("studios_slug_idx").on(t.slug),
]);

// ─── Users ────────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  fullName: text("full_name"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("users_email_idx").on(t.email),
]);

// ─── Studio Members ───────────────────────────────────────────────────────────

export const studioMembers = pgTable("studio_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  studioId: uuid("studio_id").notNull().references(() => studios.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: studioMemberRoleEnum("role").notNull().default("member"),
  invitedAt: timestamp("invited_at").notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at"),
}, (t) => [
  uniqueIndex("studio_members_studio_user_idx").on(t.studioId, t.userId),
  index("studio_members_studio_idx").on(t.studioId),
]);

// ─── Templates ────────────────────────────────────────────────────────────────

export const templates = pgTable("templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  studioId: uuid("studio_id").notNull().references(() => studios.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  emoji: text("emoji").notNull().default("📁"),
  revisionRounds: integer("revision_rounds"), // null = unlimited
  deadlineDays: integer("deadline_days"),      // null = no deadline
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("templates_studio_idx").on(t.studioId),
]);

// ─── Clients ──────────────────────────────────────────────────────────────────

export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  studioId: uuid("studio_id").notNull().references(() => studios.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  avatarUrl: text("avatar_url"),
  // tracks whether this client has seen the first-time welcome screen (keyed by email)
  welcomeSeen: boolean("welcome_seen").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("clients_studio_idx").on(t.studioId),
  uniqueIndex("clients_studio_email_idx").on(t.studioId, t.email),
]);

// ─── Projects ─────────────────────────────────────────────────────────────────

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  studioId: uuid("studio_id").notNull().references(() => studios.id, { onDelete: "cascade" }),
  clientId: uuid("client_id").notNull().references(() => clients.id),
  templateId: uuid("template_id").references(() => templates.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  status: projectStatusEnum("status").notNull().default("active"),
  // portal access token — included in the client link
  portalToken: text("portal_token").notNull(),
  // read-only collaborator token — permanent view-only access link
  collaboratorToken: text("collaborator_token").notNull().unique().default(sql`gen_random_uuid()::text`),
  maxRounds: integer("max_rounds"),     // null = unlimited
  deadline: timestamp("deadline"),
  // tracks which "days before deadline" reminders have been sent (e.g. [5, 3, 1])
  deadlineRemindersSent: jsonb("deadline_reminders_sent").$type<number[]>().default([]),
  // set when the project is auto-frozen because the approval deadline passed
  overdueNotifiedAt: timestamp("overdue_notified_at"),
  frozenAt: timestamp("frozen_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("projects_studio_idx").on(t.studioId),
  index("projects_client_idx").on(t.clientId),
  uniqueIndex("projects_portal_token_idx").on(t.portalToken),
]);

// ─── Project Collaborators ────────────────────────────────────────────────────

export const projectCollaborators = pgTable("project_collaborators", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  // earliest round they can see; null = all rounds from the start
  accessFromRound: integer("access_from_round"),
  addedAt: timestamp("added_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("project_collaborators_idx").on(t.projectId, t.userId),
]);

// ─── Project Assignments (internal team members assigned to a project) ────────

export const projectAssignments = pgTable("project_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  assignedAt: timestamp("assigned_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("project_assignments_idx").on(t.projectId, t.userId),
]);

// ─── Rounds ───────────────────────────────────────────────────────────────────

export const rounds = pgTable("rounds", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  roundNumber: integer("round_number").notNull(),
  status: roundStatusEnum("status").notNull().default("draft"),
  studioNote: text("studio_note"),       // optional note from studio to client
  sentAt: timestamp("sent_at"),
  deadline: timestamp("deadline"),
  feedbackSubmittedAt: timestamp("feedback_submitted_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("rounds_project_idx").on(t.projectId),
  uniqueIndex("rounds_project_round_idx").on(t.projectId, t.roundNumber),
]);

// ─── Proof Files ──────────────────────────────────────────────────────────────

export const proofFiles = pgTable("proof_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  roundId: uuid("round_id").notNull().references(() => rounds.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  fileSizeBytes: integer("file_size_bytes"),
  mimeType: text("mime_type"),
  pageCount: integer("page_count"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
}, (t) => [
  index("proof_files_round_idx").on(t.roundId),
]);

// ─── Proof Pages ──────────────────────────────────────────────────────────────

export const proofPages = pgTable("proof_pages", {
  id: uuid("id").primaryKey().defaultRandom(),
  proofFileId: uuid("proof_file_id").notNull().references(() => proofFiles.id, { onDelete: "cascade" }),
  roundId: uuid("round_id").notNull().references(() => rounds.id, { onDelete: "cascade" }),
  pageNumber: integer("page_number").notNull(),
  // rendered image URL (generated server-side for the viewer)
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("proof_pages_round_idx").on(t.roundId),
  uniqueIndex("proof_pages_file_page_idx").on(t.proofFileId, t.pageNumber),
]);

// ─── Feedback Submissions ─────────────────────────────────────────────────────

// One active submission per round per client — archived (not deleted) when round is reopened
export const feedbackSubmissions = pgTable("feedback_submissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  roundId: uuid("round_id").notNull().references(() => rounds.id, { onDelete: "cascade" }),
  clientId: uuid("client_id").notNull().references(() => clients.id),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
  // overall round decision derived from page decisions
  overallDecision: pageFeedbackDecisionEnum("overall_decision"),
  // set when a studio reopens the round — preserves the record for history
  archivedAt: timestamp("archived_at"),
});

// ─── Page Feedback ────────────────────────────────────────────────────────────

export const pageFeedback = pgTable("page_feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  submissionId: uuid("submission_id").notNull().references(() => feedbackSubmissions.id, { onDelete: "cascade" }),
  proofPageId: uuid("proof_page_id").notNull().references(() => proofPages.id, { onDelete: "cascade" }),
  decision: pageFeedbackDecisionEnum("decision").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("page_feedback_submission_idx").on(t.submissionId),
  uniqueIndex("page_feedback_submission_page_idx").on(t.submissionId, t.proofPageId),
]);

// ─── Project Files ────────────────────────────────────────────────────────────
// Studio-uploaded reference files (moodboards, pitch decks, etc.) — not round proofs

export const projectFiles = pgTable("project_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  fileSizeBytes: integer("file_size_bytes"),
  mimeType: text("mime_type"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
}, (t) => [
  index("project_files_project_idx").on(t.projectId),
]);

// ─── Activity Log ─────────────────────────────────────────────────────────────

export const activityLog = pgTable("activity_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  studioId: uuid("studio_id").notNull().references(() => studios.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
  roundId: uuid("round_id").references(() => rounds.id, { onDelete: "set null" }),
  // who did the thing — either a studio user or a client (one will be null)
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  clientId: uuid("client_id").references(() => clients.id, { onDelete: "set null" }),
  action: text("action").notNull(), // e.g. "round.sent", "feedback.submitted", "project.frozen"
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("activity_log_studio_idx").on(t.studioId),
  index("activity_log_project_idx").on(t.projectId),
  index("activity_log_created_idx").on(t.createdAt),
]);

// ─── Magic Links ──────────────────────────────────────────────────────────────

export const magicLinks = pgTable("magic_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  token: text("token").notNull(),       // hashed before storage
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("magic_links_token_idx").on(t.token),
  index("magic_links_email_idx").on(t.email),
]);

// ─── Sessions ─────────────────────────────────────────────────────────────────

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("sessions_token_idx").on(t.token),
  index("sessions_user_idx").on(t.userId),
]);

// ─── Relations ────────────────────────────────────────────────────────────────

export const studiosRelations = relations(studios, ({ many }) => ({
  members: many(studioMembers),
  templates: many(templates),
  clients: many(clients),
  projects: many(projects),
  activityLog: many(activityLog),
}));

export const usersRelations = relations(users, ({ many }) => ({
  studioMemberships: many(studioMembers),
  collaborations: many(projectCollaborators),
  sessions: many(sessions),
  activityLog: many(activityLog),
}));

export const studioMembersRelations = relations(studioMembers, ({ one }) => ({
  studio: one(studios, { fields: [studioMembers.studioId], references: [studios.id] }),
  user: one(users, { fields: [studioMembers.userId], references: [users.id] }),
}));

export const templatesRelations = relations(templates, ({ one }) => ({
  studio: one(studios, { fields: [templates.studioId], references: [studios.id] }),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  studio: one(studios, { fields: [clients.studioId], references: [studios.id] }),
  projects: many(projects),
  feedbackSubmissions: many(feedbackSubmissions),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  studio: one(studios, { fields: [projects.studioId], references: [studios.id] }),
  client: one(clients, { fields: [projects.clientId], references: [clients.id] }),
  template: one(templates, { fields: [projects.templateId], references: [templates.id] }),
  rounds: many(rounds),
  collaborators: many(projectCollaborators),
  activityLog: many(activityLog),
}));

export const roundsRelations = relations(rounds, ({ one, many }) => ({
  project: one(projects, { fields: [rounds.projectId], references: [projects.id] }),
  proofFiles: many(proofFiles),
  proofPages: many(proofPages),
  feedbackSubmissions: many(feedbackSubmissions),
}));

export const proofFilesRelations = relations(proofFiles, ({ one, many }) => ({
  round: one(rounds, { fields: [proofFiles.roundId], references: [rounds.id] }),
  pages: many(proofPages),
}));

export const proofPagesRelations = relations(proofPages, ({ one, many }) => ({
  proofFile: one(proofFiles, { fields: [proofPages.proofFileId], references: [proofFiles.id] }),
  round: one(rounds, { fields: [proofPages.roundId], references: [rounds.id] }),
  pageFeedback: many(pageFeedback),
}));

export const feedbackSubmissionsRelations = relations(feedbackSubmissions, ({ one, many }) => ({
  round: one(rounds, { fields: [feedbackSubmissions.roundId], references: [rounds.id] }),
  client: one(clients, { fields: [feedbackSubmissions.clientId], references: [clients.id] }),
  pageFeedback: many(pageFeedback),
}));

export const pageFeedbackRelations = relations(pageFeedback, ({ one }) => ({
  submission: one(feedbackSubmissions, { fields: [pageFeedback.submissionId], references: [feedbackSubmissions.id] }),
  proofPage: one(proofPages, { fields: [pageFeedback.proofPageId], references: [proofPages.id] }),
}));
