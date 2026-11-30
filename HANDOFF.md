# HANDOFF — PSPO Study Platform

**Date:** 2026-11-30  
**Version:** 2.12.0  
**Branch:** `develop`  
**Linear project:** [StudyGroup V3](https://linear.app/study-group-pspo/project/study-group-ec4955894074/)

---

## Objective

Interactive certification prep platform (PSPO-I / PSM) for a study group. Users take randomised quizzes, review their mistakes, track their progress over time and get coached toward certification. Teachers/admins manage questions, modules and users from a dedicated admin panel.

The platform is used in real study sessions — reliability and admin ergonomics are primary concerns.

---

## Architecture decisions

| Decision | Why |
|---|---|
| **HashRouter** (not BrowserRouter) | GitHub Pages has no server-side routing; hashes avoid 404s on direct links |
| **Firebase** (Auth + Firestore + Functions) | Low operational overhead for a small-team project; Magic Link auth removes password friction |
| **Zustand** for client state | Lightweight, selector-based API prevents unnecessary re-renders without boilerplate |
| **TanStack Query** for server state | Handles caching, background refetch, and stale-while-revalidate without manual fetch logic |
| **Feature folders** (`src/features/`) | Each domain is self-contained; easier to hand off or delete a feature without touching others |
| **React 19 + Vite** | `useActionState` for forms, React Compiler for memoization; Vite for fast DX |
| **Cloud Functions for email** | Inactivity emails need a server-side scheduler — the `certification.ts` scheduled job runs daily |
| **`activity/` → Linear** | Drop a `.md` file in `activity/`, push, GitHub Actions auto-posts it as a Linear project update |

---

## What works (as of v2.12.0)

### Quiz engine
- Randomised questions per session, filtered by module (PSPO-I, PSM, etc.)
- Single and multi-answer questions, timer, score calculation
- Mode correction in-session + full review after completion
- Domain-level performance breakdown in the sidebar after a quiz (STU-9/10)
- PDF export of quiz results, review and profile history (STU-32)

### Profile
- Bookmarked questions
- **"My Quizzes" table** — full history with tabs by module, session number, date, score (STU-30)
- Link to review any past quiz from the history (QuizReview page)

### Admin dashboard (STU-28)
- KPI counters: questions / users / modules (each linking to the edit page)
- Quizzes-per-day chart (filterable by month / quarter / year; env-tagged)
- Info message card with publish/unpublish toggle and audience targeting
- ROTI stats block

### Admin — Users tab (STU-33)
- User-only table (excludes teachers and admins)
- Columns: name, email, created date, total quiz count (tooltip by module), 4-week mini sparkline, delete action
- Roles tab separated
- Read-only user profile view

### Info message system (STU-23/24/25)
- Create/edit/publish/unpublish a message from the admin panel
- Audience toggle: all visitors vs. connected users only
- Pop-up shown on Home when published (dismissable, one-time per session)

### Certification & inactivity emails (STU-31)
- Daily Cloud Function job (`functions/src/certification.ts`)
- At J+15 of inactivity: sends an email asking if the user has dropped out or is certified
- "Yes, I'm certified" CTA → redirects to the Certification page to record the result
- Certification page stores the certification date and module in Firestore

### ROTI (STU-5/6/7)
- Pop-up at end of quiz (one per 30 days per user)
- Dedicated explainer page (`/roti`)
- Admin stats block showing rating distribution

### Question import
- Excel template generation + file import in the admin modules panel (linked to STU-34 — code shipped in v2.12.0, Linear status not yet updated)

### Module management
- Create/edit/delete modules with question count, timer, passing threshold, domain percentages
- Rename with automatic question migration; duplicate title validation

---

## What remains / open issues

| Issue | Status | Priority | Description |
|---|---|---|---|
| [STU-34](https://linear.app/study-group-pspo/issue/STU-34) | Todo (⚠️ code is done — update Linear) | Urgent | Excel template for question import — shipped in v2.12.0, Linear status needs to be set to Done |
| [STU-26](https://linear.app/study-group-pspo/issue/STU-26) | Boite à idées | High | Keyword highlighting: Scrum key terms in **green bold**, red-flag terms in **red bold** in question cards (quiz correction, profile bookmarks/errors) |
| [STU-27](https://linear.app/study-group-pspo/issue/STU-27) | Boite à idées | Medium | Admin session attendance tracker — tabs per session, presence table, sortable by name |

---

## Key files

```
src/
├── stores/
│   ├── useQuestionsStore.ts      # Quiz engine core: questions, answers, scoring, bookmarks
│   ├── useUserStore.ts           # Auth state, roles
│   └── useQuizStatsStore.ts      # Timing & performance analytics
│
├── features/
│   ├── admin/                    # Admin dashboard, users tab, info message, ROTI stats
│   ├── certification/            # Certification page + API
│   ├── info-popup/               # Info message pop-up (shown on Home)
│   ├── quiz/                     # Quiz engine components, correction mode
│   └── roti/                     # ROTI pop-up, explainer page, admin stats
│
├── pages/
│   ├── Admin.tsx                 # Admin dashboard (counters, chart, info msg, ROTI)
│   ├── AdminModules.tsx          # Module & question management, Excel import
│   ├── Profile.tsx               # User profile: bookmarks + My Quizzes table
│   ├── QuizReview.tsx            # Full review of a past quiz session
│   ├── Certification.tsx         # Certification declaration page
│   └── Roti.tsx                  # ROTI explainer page
│
└── utils/routes/index.tsx        # All route definitions (HashRouter)

functions/src/
├── index.ts                      # setUserRole, onUserCreated, deleteUser
└── certification.ts              # Daily inactivity email job (Cloud Scheduler)
```

---

## Infrastructure

- **Hosting:** GitHub Pages at `/pspo/` — deploy with `npm run deploy`
- **Backend:** Firebase project (Auth + Firestore + Cloud Functions Node 22)
- **Functions deploy:** `npm run deploy` from `/functions`
- **Environment vars:** `VITE_FIREBASE_*` in `.env.local` (never committed)
- **Linear:** workspace `study-group-pspo`, issue prefix `STU-`, project [StudyGroup V3](https://linear.app/study-group-pspo/project/study-group-ec4955894074/)
- **Activity updates:** drop a `.md` in `activity/` and push → auto-posted to Linear as project update

---

## Running locally

```bash
npm run dev          # dev server at http://localhost:3000
npm run test:run     # all tests once
npm run build        # TypeScript check + production build
```

Cloud Functions emulator (from `/functions`):

```bash
npm run serve
```
