---
name: Folivo project context
description: Core tech stack, structure decisions, and what's been built for Folivo v1
type: project
---

Folivo is a SaaS client portal platform for small creative studios (1–50 people) at folivo.studio.

**Stack chosen:**
- Next.js 15 (App Router, standalone output)
- TypeScript + Tailwind CSS (Plus Jakarta Sans font)
- Drizzle ORM + PostgreSQL
- Resend for transactional email (magic links)
- jose for JWT session tokens (stored in httpOnly cookie `folivo_session`)
- Cloudflare R2 (planned) for file storage
- Docker + fly.io (London region, `lhr`) for deployment

**Auth flow:** Magic link only — no passwords. Token hashed with SHA-256 before storage, 15-min expiry, consumed on first use. Session = signed JWT wrapping a DB session token (30-day expiry).

**Key schema tables:** studios, users, studio_members, clients, projects (with portalToken), templates, rounds, proof_files, proof_pages, feedback_submissions (one per round, locked on submit), page_feedback, activity_log, magic_links, sessions.

**File structure root:** C:\Users\lilyf\Downloads\Folivo.Studio

**Why:** To apply the full Folivo v1 product design handoff doc — all brand, screen, and interaction decisions were provided upfront by the founder.

**How to apply:** When building screens or features, refer to the handoff doc in the conversation for colour tokens, spacing, and interaction rules. Use the design system classes in globals.css (`.field-input`, `.btn-primary`, `.btn-sage`, `.card`, `.badge-*`).
