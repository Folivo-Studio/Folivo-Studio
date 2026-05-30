import type { ProjectStatus, SerializedProject } from "./dashboard";

export type PageStatus = "approved" | "changes" | "pending";

export type ProofPage = {
  id: string;
  proofFileId: string;
  pageNumber: number;
  label: string;
  mimeType: string | null;
  status: PageStatus;
  previewUrl: string | null;
  feedback: {
    comment: string;
    author: string;
    timestamp: string; // ISO
    locked: boolean;
  } | null;
};

export type RoundStatus = "draft" | "sent" | "feedback_received" | "complete";

export type ArchivedSubmissionPage = {
  id: string;       // proofPageId
  label: string;    // file name
  decision: "approved" | "changes_requested";
  notes: string;
};

export type ArchivedSubmission = {
  id: string;
  overallDecision: "approved" | "changes_requested";
  submittedAt: string; // ISO
  archivedAt: string;  // ISO — when the round was reopened
  pages: ArchivedSubmissionPage[];
};

export type Round = {
  id: string;
  roundNumber: number;
  sentDate: string | null;     // ISO — null when still a draft
  feedbackDate: string | null; // ISO
  status: RoundStatus;
  overallDecision: "approved" | "changes_requested" | null;
  pages: ProofPage[];
  archivedSubmissions: ArchivedSubmission[];
};

export type Collaborator = {
  id: string;
  name: string;
  avatarUrl: string | null;
  email: string;
};

export type AssignedMember = {
  userId: string;
  name: string | null;
  email: string;
  avatarUrl: string | null;
};

export type ActivityEntry = {
  id: string;
  text: string;
  timestamp: string; // ISO
};

export type ProjectFile = {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string | null;
  fileSizeBytes: number | null;
  uploadedAt: string; // ISO
};

export type ProjectDetail = {
  id: string;
  name: string;
  status: ProjectStatus;
  clientName: string;
  clientEmail: string;
  clientAvatarUrl: string | null;
  startedAt: string;       // ISO
  deadline: string | null; // ISO
  currentRound: number;
  maxRounds: number | null;
  lastActivity: string;    // ISO
  portalToken: string;
  collaboratorToken: string;
  collaborators: Collaborator[];
  assignedMembers: AssignedMember[];
  studioMembers: AssignedMember[]; // all members in the studio (for the assign dropdown)
  rounds: Round[];
  activity: ActivityEntry[];
  projectFiles: ProjectFile[];
  // All other completed projects sharing the same client email
  pastProjects: SerializedProject[];
};
