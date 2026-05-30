# Pre-Launch Checklist — Folivo v1

Everything that must be resolved before going live.
Also tracked in Notion: https://www.notion.so/357e6cf691828133ae4de6863c1cc7be

---

## Validation & UX

- [ ] **Onboarding** — steps can be advanced without filling anything in. Re-add per-step validation.
- [ ] **New Project modal** — all steps can be skipped. Re-add `canAdvance` validation per step.
- [ ] **New Project modal** — "Create project" button closes the modal but does not save to the database.

---

## Auth & Security

- [ ] **`middleware.ts`** — remove dev bypass (`if NODE_ENV === 'development' return next`) before going live.
- [ ] **`lib/auth/session.ts`** — remove `DEV_SESSION` mock. Activate real JWT session logic.
- [ ] **`app/onboarding/page.tsx`** — auth guard is commented out. Restore it.

---

## Real Data — Replace All Dev Stubs

- [ ] **Dashboard** (`app/dashboard/page.tsx`) — replace `DEV_PROJECTS` and `DEV_STATS` with real DB queries.
- [ ] **Completed Projects** (`app/completed/page.tsx`) — replace `DEV_COMPLETED`.
- [ ] **Project Detail** (`app/projects/[id]/page.tsx`) — always loads same dev project regardless of URL `id` param.
- [ ] **Notifications** (`app/notifications/page.tsx`) — replace `DEV_NOTIFICATIONS`, wire up real notification system.
- [ ] **Settings** — Brand, Team, Billing, Account panels all use hardcoded dev data. Save bar does nothing.

---

## Features Not Yet Built

- [ ] **Stripe** — subscription billing not integrated. Required before charging users. Wire up in `app/settings/billing`.
- [ ] **File uploads** — upload zones exist on New Project and Project Detail but files go nowhere. Needs storage (S3 or Fly volumes).
- [ ] **Team invite emails** — "Send invite" in Settings > Team does nothing. Needs Resend integration.
- [ ] **Portal token generation** — hardcoded as `dev-portal-*`. Real unique tokens must be generated per project on creation.
- [ ] **Send reminder** — removed from Notifications for v1. Revisit in a later version once email setup is complete.

---

## Client-Side Screens Still To Build

- [ ] Screen 7 — First-time welcome screen
- [ ] Screen 8 — Client empty state
- [ ] Screen 9 — Proof entry screen
- [ ] Screen 10 — Per-page proof viewer and feedback flow
- [ ] Screen 11 — Feedback locked confirmation
- [ ] Screen 12 — Client portal home
- [ ] Screen 13 — White-label portal
