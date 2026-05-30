# Folivo v2 Feature Notes

Ideas and deferred features to build after the core platform is stable.

---

## Persistent Feedback History (rounds tab + portal)

Feedback should never disappear. Every submission — including those from reopened rounds — must remain visible as a running historical record on both the studio and client sides.

**Current state:**
- When a round is reopened, the previous submission is soft-deleted (`archivedAt` timestamp set)
- The studio rounds tab shows an "Previous Feedback" row per archived submission (decision + date)
- The portal entry screen shows the same archived rows
- BUT: the per-page notes from the archived submission are not surfaced anywhere — only the overall decision is shown

**What this requires:**
- The "Previous Feedback" rows on the studio rounds tab should be expandable — clicking one reveals the full per-page breakdown (decision + notes) for that archived submission
- Same on the portal entry screen — each archived submission row should expand to show the page-level feedback
- `getSubmittedFeedback` already falls back to the most recent archived submission when no active one exists, but a full history view (all archived submissions, all pages) is not yet built
- Consider a dedicated `/portal/[token]/proof/[roundId]/history` page or a modal that shows the full annotated history across all submissions for a round

---

## Previous Feedback Panel in Proof Reviewer (client-side)

When the client is actively reviewing a proof (on the `/review` page), they should be able to reference what they said on a previous submission for each file/page without leaving the review screen.

**Design:**
- A collapsible drawer or slide-in panel attached to each file/page in the reviewer
- Collapsed by default — client clicks to expand
- Shows their previous decision (approved / changes) and written note for that specific page
- Only appears when there IS a previous archived submission for this round (i.e. the round was reopened)
- Should be clearly labelled "Your previous feedback" so it doesn't confuse with the current review

**What this requires:**
- `getProofReview` needs to fetch archived page-level feedback for the round (join `feedbackSubmissions` where `archivedAt IS NOT NULL` → `pageFeedback` rows)
- Pass the previous notes down to the `ProofReviewer` component, keyed by `proofPageId`
- Add the collapsible UI to each page/file panel in the reviewer

---

## Multiple Clients (per project)

Allow more than one client contact to submit feedback on a project.

**Design decisions already made:**
- Only the primary client (and any additional clients) can submit feedback — collaborators remain view-only
- Once **any** client submits for a round AND the grace period passes, the round locks for all clients
- If one client submits during the grace period, the other client(s) can still submit until it closes

**What this requires:**
- New `portal_clients` table: `{ id, project_id, email, name, token (unique, permanent), added_at }`
- Each additional client gets their own permanent portal token (same UX as collaborator token)
- Portal lookup checks all token sources (main `portal_token` + `portal_clients.token`)
- `feedback_submissions` gets a `portal_client_id` nullable FK so we know who submitted
- Round close logic: first submission timestamp + grace period → locked for everyone
- Studio side: show submissions from multiple clients side by side on the round view

**Related:** The `archivedAt` pattern on `feedbackSubmissions` already supports multiple submissions per round, which makes this cleaner to build.

---

## Invoices

Billing/invoicing features scoped to v3.

- Members should not see invoices (cost visibility is sensitive)
- Invoice data should be in a separate section of the app
- Only owners (and optionally admins) should have access
