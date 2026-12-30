# Frontend Progress Report

## Project Title
**Skill Bridge** — An AI-Powered Academic Collaboration and Skill-Sharing Platform

## GitHub Repository Link
- **Repository:** [https://github.com/Sha-bab/cse4104-7c-t01-skill-bridge](https://github.com/Sha-bab/cse4104-7c-t01-skill-bridge)

---

## Required Development Tasks — Completion Status

All **7 required development tasks** have been implemented for the MVP (with minor UI polish items noted under Remaining / Planned Polish):

| # | Development Task | Status | Summary of Implementation |
|---|---|---|---|
| 1 | **Frontend Project Setup** | **Completed** | React 18 + Vite + TypeScript (`strict: true`) + Tailwind CSS + React Router 6 + Axios + Socket.IO Client, structured modularly under `client/src/` (`pages/`, `components/`, `context/`, `services/`, `__tests__/`). |
| 2 | **Develop the User Interface** | **Completed** | All **24 pages** built: Landing (`/welcome`), Login (`/login`, `/admin/login`), Registration (`/register`), Email Verification (`/verify-email`), Dashboard (`/`), Profile (`/profile`, `/users/:id`), Notes (`/notes`, `/notes/upload`, `/notes/:id`, `/my-notes`), AI Assistant (`/ai`, `/ai/history`), Skill Exchange (`/skills`, `/skills/new`, `/skills/:id`), Chat (`/chat`), Notifications (`/notifications`), and Admin Panel (`/admin/*`). |
| 3 | **Backend API Integration** | **Completed** | All pages load and mutate data dynamically via the Express `/api/v1` REST API (`services/api.ts`) and Socket.IO (`context/Realtime.tsx`), with no static/hardcoded data on authenticated screens. |
| 4 | **Authentication Flow** | **Completed** | Login, Logout, in-memory JWT access token + `httpOnly` rotating refresh cookie (`POST /auth/refresh`), protected routes, role-based access (Student, Faculty, Admin), and verification/suspension handling in `AuthContext.tsx` and `Layout.tsx`. |
| 5 | **Form Validation** | **Completed** | Required fields (`required`), email format (`type="email"`), password length rules (`minLength={8}`, `maxLength={72}`), description length (`minLength={10}`), 6-digit OTP validation, PDF file checks, duplicate-submit prevention (`disabled={busy}`), and user-friendly server error messages (`errorText`). |
| 6 | **Responsive Design** | **Completed** | Responsive Tailwind breakpoints (`sm:`, `md:`, `lg:`) across desktop, tablet, and mobile: desktop sidebar (`lg:grid-cols-[15rem_1fr]`) switching to a fixed scrollable bottom tab bar on tablet/mobile (`lg:hidden`), responsive grids, and accessible `44px+` touch targets. |
| 7 | **User Experience Improvements** | **Completed** | Loading indicators (`busy` button states & loading labels), success banners & real-time toast alerts (`role="status"`), error alerts (`role="alert"`), `Empty` state components, confirmation dialogs (`window.confirm` for cancellations/deletions), and accessible navigation. *(Skeleton loaders and retry buttons are planned as post-MVP polish.)* |

---

## Frontend Technology Stack

| Category | Technology | Purpose |
|---|---|---|
| **UI Framework** | React 18 (`^18.2.0`) | Component-based UI rendering |
| **Language** | TypeScript (`^5.3.0`, strict mode) | Static typing (`strict: true`, `noUnusedLocals`, `noUnusedParameters`) |
| **Build Tool** | Vite (`^5.0.0`) | Fast dev server (port 5173) and production bundling |
| **Routing** | React Router DOM (`^6.21.0`) | Client-side routing and role-based route trees |
| **Styling** | Tailwind CSS (`^3.4.0`), PostCSS, Autoprefixer | Design tokens, responsive layout, utility styling |
| **HTTP Client** | Axios (`^1.6.0`) | REST API communication, interceptors, blob downloads |
| **Real-Time** | Socket.IO Client (`^4.8.4`) | Live chat messaging and real-time notifications |
| **Testing (Configured)** | Vitest (`^2.1.9`), React Testing Library (`^16.3.3`), jsdom | Unit & component test suite (`client/src/__tests__/`) |
| **Typography & Icons** | Plus Jakarta Sans, Material Symbols Outlined | Consistent typography and iconography |

---

## Completed Pages

All **24 pages** across the public, student/faculty, and admin route trees have been implemented in `client/src/pages/` and wired in `client/src/App.tsx`:

### Public & Authentication Routes
| Route | Page Component | Description |
|---|---|---|
| `/welcome` | `Landing.tsx` | Public landing page with sticky navigation, hero section, and feature overview (notes, AI, skill exchange, verified community) |
| `/login` | `Login.tsx` | Student and faculty sign-in with show/hide password toggle and account suspension/block reason alerts |
| `/register` | `Register.tsx` | Student/faculty registration switch, 3-step progress indicator, and department selection |
| `/verify-email` | `VerifyEmail.tsx` | 6-digit OTP verification input (paste & arrow-key support) with 30-second resend cooldown |
| `/admin/login` | `Login.tsx` (`admin`) | Dedicated administrator sign-in page |

### Student & Faculty Routes (`Layout`)
| Route | Page Component | Description |
|---|---|---|
| `/` | `Dashboard.tsx` / `Status.tsx` | Verified users see activity counts, recent notes, upcoming sessions, and recent requests; unverified users see their 3-step ID verification status |
| `/profile` | `Profile.tsx` | View/edit profile, avatar upload, offered/wanted skills (students) or expertise (faculty), and password change |
| `/users/:id` | `PublicProfile.tsx` | Public user profile and mentor rating (hides private email/ID) |
| `/notes` | `Notes.tsx` | Approved notes library with keyword search, course, teacher, semester, section filters, sorting, and pagination |
| `/notes/upload` | `Upload.tsx` | Drag-and-drop PDF upload with course, optional teacher, section, and description |
| `/notes/:id` | `NoteDetail.tsx` | Note details, authenticated PDF download/preview, 1–5 star reviews, and "Ask AI" shortcut |
| `/my-notes` | `MyNotes.tsx` | User's uploaded notes table with approval status and rejection reasons |
| `/ai` | `AiAssistant.tsx` | RAG-powered study assistant: Q&A with source citations, automatic summaries, interactive quizzes, and private PDF upload |
| `/ai/history` | `AiHistory.tsx` | Saved AI interaction threads with replay and delete support |
| `/skills` | `SkillExchange.tsx` | Peer skill exchange (students only) with Open, My Requests, Volunteered, and Sessions tabs |
| `/skills/new` | `CreateRequest.tsx` | Create a new skill request by picking an existing skill or adding a new one |
| `/skills/:id` | `RequestDetail.tsx` | Request details, mentor volunteering, mentor selection, session scheduling (online/in-person), completion, and reviews |
| `/chat` | `Chat.tsx` | Real-time 1-on-1 conversations powered by Socket.IO with REST fallback |
| `/notifications` | `Notifications.tsx` | Notification list with mark-as-read, mark-all-read, and deep links |

### Admin Routes (`Layout admin`)
| Route | Page Component | Description |
|---|---|---|
| `/admin` | `AdminDashboard.tsx` | Overview metrics and pending notes queue preview |
| `/admin/verifications` | `Verifications.tsx` | Pending institutional ID verification queue with approve and reject-with-reason actions |
| `/admin/users` | `AdminUsers.tsx` | User search/filtering with suspend, block, and reinstate actions |
| `/admin/notes` | `NoteApprovals.tsx` | Pending note moderation queue with PDF preview/download, approve, and reject-with-reason |
| `/admin/courses` | `AdminCourses.tsx` | Create/edit courses and assign/remove verified faculty teachers |

---

## Backend APIs Integrated

The frontend communicates with the Express REST API (`/api/v1`) via `client/src/services/api.ts` and real-time events via Socket.IO in `client/src/context/Realtime.tsx`:

- **Authentication:** `POST /auth/login`, `POST /auth/admin/login`, `POST /auth/register/:role`, `POST /auth/verify-email`, `POST /auth/resend-otp`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/change-password`
- **Users & Profiles:** `GET /users/me`, `PATCH /users/me`, `GET /users/me/dashboard`, `PUT /users/me/avatar`, `GET /users/me/skills`, `PUT /users/me/skills`, `GET /users/:id`, `GET /users/:id/avatar`
- **Academic Catalog:** `GET /departments`, `GET /courses`, `GET /courses/:id`, `GET /skills`, `POST /skills`
- **Notes & Reviews:** `GET /resources`, `POST /resources`, `GET /resources/mine`, `GET /resources/:id`, `GET /resources/:id/download`, `POST /resources/:id/reviews`
- **AI Learning Assistant:** `POST /ai/ask`, `POST /ai/interactions`, `GET /ai/interactions`, `GET /ai/interactions/:id`, `DELETE /ai/interactions/:id`, `POST /ai/private-notes`
- **Skill Exchange & Sessions:** `GET /skill-requests*`, `POST /skill-requests`, `GET /skill-requests/:id`, `GET /skill-requests/:id/volunteers`, `POST /skill-requests/:id/volunteer`, `DELETE /skill-requests/:id/volunteer`, `POST /skill-requests/:id/select-mentor`, `POST /skill-requests/:id/cancel`, `GET /sessions`, `POST /sessions`, `POST /sessions/:id/complete`, `POST /sessions/:id/cancel`, `POST /sessions/:id/review`
- **Chat & Notifications:** `GET /conversations`, `GET /conversations/:id/messages`, `POST /conversations/:id/messages`, `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`, plus Socket.IO live events
- **Administration:** `GET /admin/dashboard`, `GET /admin/users`, `PATCH /admin/users/:id/status`, `POST /admin/verifications/:id/approve`, `POST /admin/verifications/:id/reject`, `GET /admin/resources/pending`, `POST /admin/resources/:id/approve`, `POST /admin/resources/:id/reject`, `POST /admin/courses`, `PATCH /admin/courses/:id`, `POST /admin/courses/:id/teachers`, `DELETE /admin/courses/:id/teachers/:facultyId`

---

## Authentication Flow

1. **Registration & Email Verification:** Users register as a Student or Faculty member on `/register` (`POST /auth/register/:role`), selecting their department from `/departments`. They are redirected to `/verify-email` to submit a 6-digit OTP (`POST /auth/verify-email`), with a 30-second resend cooldown (`POST /auth/resend-otp`).
2. **Sign-In:** Student/faculty users sign in on `/login` (`POST /auth/login`), while administrators sign in separately on `/admin/login` (`POST /auth/admin/login`).
3. **In-Memory Access Token & Rotating Refresh Cookie:** Upon login, the JWT `access_token` is stored **only in memory** (`client/src/services/api.ts`)—never in `localStorage`—while the backend sets an `httpOnly` refresh cookie (`withCredentials: true`).
4. **Automatic Token Refresh:** On app load (`AuthContext.tsx`) or when any API request returns `401 Unauthorized`, the Axios response interceptor triggers `POST /auth/refresh` using a single shared `pending` promise so parallel requests do not invalidate the rotating refresh cookie, then retries the original request once.
5. **Authenticated File Streaming:** Protected PDFs and user avatars are fetched via `api.get(..., { responseType: 'blob' })` with the `Authorization: Bearer` header (`openPdf` and `Avatar.tsx`) rather than unauthenticated links.
6. **Role & Verification Guards:** `Layout.tsx` enforces route access:
   - Unauthenticated users are redirected to `/welcome` (or `/admin/login` for admin routes).
   - Unverified users see `Status.tsx` on `/` and are restricted to Home, Profile, and Notifications.
   - Faculty members are restricted from student-only Skill Exchange and Chat routes.
   - Students and faculty cannot access `/admin/*` routes, and admins are kept within the admin panel.

---

## Current Development Progress

### Completed
- **Full MVP UI Built:** All 24 pages, shared UI primitives (`components/ui.tsx`, `components/auth.tsx`, `components/Layout.tsx`), API layer (`services/api.ts`), and real-time context (`context/Realtime.tsx`) are implemented.
- **Production Build Verified:** `tsc && vite build` compiles with **0 TypeScript errors** (`156 modules transformed`, production bundle generated in `client/dist/`).
- **Live Backend Verification:** Verified live rendering and authenticated navigation against the running Express + MongoDB backend for landing, login, registration, dashboard, notes library, AI study assistant, skill exchange, profile, and mobile responsive views.
- **Automated Test Suite Written:** 18 Vitest + React Testing Library tests exist in `client/src/__tests__/` covering route guards (`auth-guards.test.tsx`), login/API token refresh (`login-and-api.test.tsx`), and interactive components (`components.test.tsx`). *(Note: `vitest` devDependencies need to be installed in `client/` via `npm install` before running `npm test` locally.)*

### Remaining / Planned Polish
- Install `vitest` and testing-library devDependencies in `client/` and run end-to-end demo checklist (`documentation/frontend-demo-checklist.md`).
- Add department filter to `/notes`, faculty department editing on `/profile`, session rescheduling, AI failed-indexing notice/reindex button, and skeleton loaders.
- Add automated Playwright end-to-end browser tests.

---

## Screenshots

### 1. Home Page (`/welcome`)
![Home Page](../../screenshots/01-home-landing-page.png)

### 2. Login Page (`/login`)
![Login Page](../../screenshots/02-login-page.png)

### 3. Registration Page (`/register`)
![Registration Page](../../screenshots/03-registration-page.png)

### 4. Dashboard (`/`)
![Dashboard](../../screenshots/04-dashboard.png)

### 5. Major Functional Pages

#### Notes Library (`/notes`)
![Notes Library](../../screenshots/05-notes-library.png)

#### AI Study Assistant (`/ai`)
![AI Study Assistant](../../screenshots/06-ai-assistant.png)

#### Skill Exchange (`/skills`)
![Skill Exchange](../../screenshots/07-skill-exchange.png)

#### User Profile (`/profile`)
![User Profile](../../screenshots/08-profile-page.png)

### 6. Responsive Mobile View (`390×844`)
![Responsive Mobile View](../../screenshots/09-responsive-mobile-view.png)

### 7. GitHub Repository
![GitHub Repository](../../screenshots/10-github-repository.png)
