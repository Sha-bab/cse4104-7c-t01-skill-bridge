# Frontend Progress: Skill Bridge

> **Last updated:** 2026-12-25 · **Latest package:** `skill-bridge-frontend-step18.zip` (cumulative; extract over the project root)
> **Stack:** React 18 + Vite + TypeScript (strict), React Router 6, Tailwind CSS, axios, socket.io-client
> **Backend:** already built; the frontend follows `documentation/frontend-handoff.md` (generated from the backend code) and the doc set in `documentation/`.

---

## 1. Summary

| Area | Status |
|---|---|
| MVP screens (all demo-script features) | Built: 24 pages, 2 route trees (student/faculty, admin) |
| Design system (tokens, components, a11y basics) | Built from `12-design.md` and the HTML prototypes |
| Prototype matching (all 5 groups + landing) | Done by structure and copy; not checked visually in a browser |
| Type-check (strict, no unused code) | Clean (zero errors) on the step 18 sources |
| Automated tests (API mocked) | 18 tests passing |
| Run against the real backend | **Not done by me.** Needs your click-through (`frontend-demo-checklist.md`) |
| Backend audit | Part 1 done; authenticated response shapes still **unverified** |
| Docs synced | `00`, `01`, `03`, `04`, `12` updated (DEC-26 to DEC-29) |

---

## 2. What is built

### 2.1 Screens

| Route | Page file | Who | What it does |
|---|---|---|---|
| `/welcome` | `Landing.tsx` | Public | Sticky nav, hero, notes/AI/skills/verified sections. Sample cards are labelled "Example" |
| `/login` | `Login.tsx` | Student, faculty | Sign in, password show/hide, suspended/blocked reason banner |
| `/register` | `Register.tsx` | Public | Student/faculty switch, 3-step progress, department list |
| `/verify-email` | `VerifyEmail.tsx` | Public | Six code boxes (paste, arrows), 30 s resend countdown, success state |
| `/admin/login` | `Login.tsx` (`admin`) | Admin | Separate admin sign-in |
| `/` | `Dashboard.tsx` / `Status.tsx` | Student, faculty | Verified: dashboard counts and recents. Otherwise: 3-step ID check status (with rejection reason) |
| `/profile` | `Profile.tsx` | Student, faculty | View mode, Edit toggle, photo, skills offered/wanted (students), expertise (faculty), change password |
| `/users/:id` | `PublicProfile.tsx` | Verified | Public profile and mentor rating, no email or ID |
| `/notes` | `Notes.tsx` | Verified | Library: search, course, teacher (per course), semester, section, sort, paging |
| `/notes/:id` | `NoteDetail.tsx` | Verified | Details, download, reviews, star picker, "Ask AI" |
| `/notes/upload` | `Upload.tsx` | Verified | Drag-and-drop PDF, course, optional teacher/section/description |
| `/my-notes` | `MyNotes.tsx` | Verified | Status table, rejection reasons |
| `/ai` | `AiAssistant.tsx` | Verified | Pick approved note or private upload; ask with source chips and "not found"; summary; one-question-at-a-time quiz with score |
| `/ai/history` | `AiHistory.tsx` | Verified | Past threads, replay answers/summaries/quizzes, delete |
| `/skills` | `SkillExchange.tsx` | Students | Open / My requests / Volunteered / Sessions tabs, search |
| `/skills/new` | `CreateRequest.tsx` | Students | Pick or add a skill, describe the request |
| `/skills/:id` | `RequestDetail.tsx` | Students | Volunteer, select mentor, schedule session (online link or in-person with safety tip), complete, cancel, review mentor |
| `/chat` | `Chat.tsx` | Students | Conversation list and live thread (Socket.IO, REST fallback) |
| `/notifications` | `Notifications.tsx` | Verified and unverified | List, mark read, mark all read, links to the related item |
| `/admin` | `AdminDashboard.tsx` | Admin | Counts from the server, pending-notes preview |
| `/admin/verifications` | `Verifications.tsx` | Admin | Pending ID table, approve, reject with reason |
| `/admin/users` | `AdminUsers.tsx` | Admin | Search/filter, suspend, block, reinstate (reason required) |
| `/admin/notes` | `NoteApprovals.tsx` | Admin | Queue and detail view, preview/download PDF, approve, reject with reason |
| `/admin/courses` | `AdminCourses.tsx` | Admin | Add and edit courses, assign/remove verified faculty teachers |

### 2.2 Shared code (all under `client/src/`)

| File | Purpose |
|---|---|
| `services/api.ts` | axios client; token kept in memory only; **one shared refresh call** (the cookie rotates); retry once after a 401; `errorText` (shows `details.reason`); `openPdf` for protected files |
| `context/AuthContext.tsx` | Current user, login, logout, session restore via refresh |
| `context/Realtime.tsx` | Socket.IO connection, unread notification count, pop-up message, token refresh on connect error |
| `components/Layout.tsx` | Role guard; sidebar on desktop, scrollable bottom tabs on phones; notification bell; faculty hidden from student-only pages; unverified users limited to home, profile, notifications |
| `components/ui.tsx` | Status chips, stars, star picker, page header, chips, icons, initials, id/name helpers |
| `components/auth.tsx` | Auth page shell, progress steps, password field, six-box code input |
| `components/Avatar.tsx`, `Logo.tsx`, `TeacherSelect.tsx`, `AdminTabs.tsx` | Small reusable pieces |
| `index.css`, `tailwind.config.ts` | Design tokens (bridge/orchid/blush/ink colors, radius), Plus Jakarta Sans, Material Symbols, focus ring, reduced-motion |

### 2.3 Not built yet

1. **Department filter** in the notes library (the API supports it; FR-G16 lists it).
2. **Faculty department editing** (API allows it; roles doc says faculty can).
3. **Session editing** (`PATCH /sessions/:id`): you can cancel and re-schedule instead.
4. **Failed AI indexing notice** and admin **Reindex** buttons (`index_status: failed` currently looks the same as "preparing").
5. **Lazy-loaded routes and skeleton loaders** (design doc asks for them; plain "Loading…" text is used).
6. **Retry buttons** on error messages.
7. **Ask across a whole course** in the AI assistant (API accepts `course_id`).
8. Browser end-to-end tests (Playwright) and visual checking against prototypes.

Intentionally left out because your PRD cuts them: views/downloads counters, stars/leaderboard, feed, reputation and badges, project links, direct requests, Google Meet links, "Forgot password" (no backend endpoint).

---

## 3. Key decisions

| ID | Decision |
|---|---|
| DEC-26 | Frontend layout is `pages/ components/ context/ services/` (no `features/` folders, no TanStack Query) |
| DEC-27 | Access token in memory only; one shared refresh for parallel requests; socket refreshes once on connect error |
| DEC-28 | PDFs and avatars are fetched as blobs with the Bearer token (no plain download links) |
| DEC-29 | Design source is `12-design.md` plus the HTML prototypes; primary buttons use `bridge-deep` and danger text `#B91C1C` for WCAG AA contrast |
| Sessions | Scheduled directly by either participant (DEC-23); no propose/confirm step |
| Faculty | Cannot use skill exchange or chat (backend returns 403), so those links are hidden for them |

---

## 4. Quality checks

| Check | Result |
|---|---|
| `tsc` strict with unused locals/params | Zero errors (step 18 sources, in a scratch project) |
| `vitest` | 18 passing: route guards (11), login and API behavior (4), code boxes and quiz (3) |
| Failure check | A deliberate break of the login redirect made 2 tests fail, then restored |
| Syntax bug caught and fixed | `Profile.tsx` in step 15 had an extra `)`; fixed in step 16 |
| Run in a browser against the real backend | Not done by me |

**What the tests prove:** logged-out users go to `/welcome`; unverified students reach only home, profile and notifications; students cannot open admin pages and admins cannot open student pages; faculty cannot reach skills and chat; a suspended login shows the admin's reason; parallel requests share one refresh; the code boxes accept paste; the quiz locks answers and scores.

---

## 5. Backend audit status

**Part 1 (done):** server boots on port 5000; health check works; CORS allows `http://localhost:5173` with credentials; refresh cookie is `httpOnly`, `SameSite=None; Secure` in production, `Path=/api/v1/auth`; `trust proxy` is set; Socket.IO CORS matches; missing-token and validation errors use the `{ success, error: { code, message, details } }` shape the frontend reads; faculty get 403 on skill requests, sessions and conversations.

The audit's "blocking issue" (admin login returned 401) was a mistake in the audit: admins must use `POST /auth/admin/login`, not `/auth/login`.

**Part 2 (pending):** run the second audit prompt to capture real authenticated responses. Until then these are **assumptions** in the frontend:

| Assumption | Where used | If wrong |
|---|---|---|
| Note state is in `approval_status` or `status` | `ui.tsx` `statusOf` | Chips show "pending" |
| `course_id`, `faculty_id`, `uploader_id` come populated with names | notes pages, admin approvals | Blank course/teacher/uploader names |
| `select-mentor` wants the volunteer's **user** id | `RequestDetail.tsx` | Selecting a mentor fails |
| Volunteer items have a populated `volunteer_id` user | `RequestDetail.tsx` | Names show as "Student" |
| Notification text is in `message` or `title` | `Notifications.tsx`, `Realtime.tsx` | Shows the notification type name |
| Chat `message:new` payload is the message or `{ message }`; messages sorted client-side | `Chat.tsx` | Messages missing or out of order |
| Admin dashboard returns numeric counts | `AdminDashboard.tsx` | Cards empty |
| AI summary/quiz stored in `response` as JSON string or object | `AiHistory.tsx` | History shows raw text |

---

## 6. Open items

### Needs action from you
- [ ] In `client/`: `npm i -D vitest@2 jsdom @testing-library/react@16 @testing-library/dom @testing-library/user-event @testing-library/jest-dom@6`
- [ ] Add `"test": "vitest run"` to `client/package.json` scripts
- [ ] Add `"exclude": ["src/__tests__", "src/test"]` to `client/tsconfig.json` so test files never break `npm run build`
- [ ] Create `client/.env.example` with `VITE_API_BASE_URL=http://localhost:5000/api/v1` and copy it to `client/.env` (keep `.env` in `.gitignore`)
- [ ] **Backend:** allow the `admin` role on `GET /courses` and `GET /courses/:id` (the admin Courses page needs it)
- [ ] Run the second backend audit and send `backend-readiness-2.md`
- [ ] Run the full `frontend-demo-checklist.md` and report any failures
- [ ] Before deploying: set `CLIENT_URL` to the exact frontend URL, `VITE_API_BASE_URL` to the API URL, and confirm login survives a page refresh on the live site

### Next steps for me
1. Patch any field mismatches found by audit part 2.
2. Build the not-yet-built items in section 2.3 (items 1 to 5 first).
3. Playwright tests from the demo checklist once the backend can run in CI.
4. Update `12-design.md` after your click-through, listing where the build differs from the prototypes.

---

## 7. Package history

| Package | Added |
|---|---|
| step1 to step2 | Design tokens, API client, auth context, login, admin approval, registration, code verification, status |
| step3 | Notes: library, detail, upload, My notes, admin note approval |
| step4 | AI assistant (ask, summary, quiz, private upload) |
| step5 | Skill exchange: requests, volunteers, mentor selection, sessions, review |
| step6 | Chat and notifications (Socket.IO) |
| step7 | Admin dashboard, users, courses |
| step8 | Student dashboard, profile and skills, public profile |
| step9 | Polish: landing page, sidebar and mobile tabs, accessibility, demo checklist |
| step10 | AI history, course editing |
| step11 | Docs sync; auth screens matched to prototypes |
| step12 | Student core screens matched to prototypes |
| step13 | AI screens matched; private notes can be reopened |
| step14 | Skill exchange screens matched |
| step15 to step16 | Profile, admin and registration status matched; landing page; **fixes a syntax error in step 15** |
| step17 | 14 automated tests |
| step18 | Faculty/student navigation fix, notifications for unverified users, 18 tests |

Always extract the **newest** zip over the project root: each one contains everything before it.

---

## 8. Related documents

`documentation/frontend-handoff.md` (API reference from code) · `frontend-demo-checklist.md` · `frontend-testing.md` · `12-design.md` · `03-architecture-and-project-structure.md` §6 · `00-index-and-conventions.md` (DEC-26 to DEC-29)
