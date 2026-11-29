# Plan

> Timeline from Proposal §6 (12 weeks). Task lists are derived from FR/UC/NFR; priorities from `00` §5. Gaps in the proposal timeline are flagged in §3.

## 1. Phase overview

| Phase | Activities (Proposal) | Week | Status |
|---|---|---|---|
| 1 | Team formation and initial project planning | 1 | ☐ |
| 2 | Requirement analysis and project planning (**this doc set**) | 2 | ☐ |
| 3 | Frontend and backend environment setup | 3 | ☐ |
| 4 | User registration, login and verification | 4 | ☐ |
| 5 | User profiles and admin management | 5 | ☐ |
| 6 | Notes and educational video upload system | 6 | ☐ |
| 7 | Resource approval, search, ratings and reviews | 7 | ☐ |
| 8–9 | AI assistant integration and RAG implementation | 8–9 | ☐ |
| 10 | Skill request and peer learning session system | 10 | ☐ |
| 11 | Google Meet scheduling and notifications | 11 | ☐ |
| 12 | System testing, debugging and final improvements | 12 | ☐ |

## 2. Phase detail (tasks, FR coverage, definition of done)

### Phase 1–2: Planning
- Finalise this doc set; **resolve blocking DECs** (§5).
- DoD: DEC-01, 02, 05, 06, 07, 08, 09, 15, 16, 22 answered or explicitly deferred.

### Phase 3: Environment setup *(NFR-06, 14, 17)*
- Monorepo (DEC-13), TypeScript config, ESLint/Prettier, `.env.example` (`08` §10).
- Express app skeleton, error handler, response envelope, request validation, logger, `/health`.
- Mongo Atlas connection; Mongoose base setup; seed script for departments + first admin (DEC-16).
- React + Vite + Tailwind + Router + TanStack Query; API client; route-guard scaffolding; admin route tree.
- Adapters scaffolded with interfaces (`08` §5); GitHub Actions CI (lint, type-check, test, build).
- Deploy "hello" to Vercel/Netlify + Render/Railway to prove pipeline.
- **DoD:** CI green; both apps deployed; `/health` reachable; one sample test passes.

### Phase 4: Registration, login, verification *(FR-01–07, FR-G01, G02, FR-46; UC-01–03, UC-17)*
- Models: `user`, `profile`, `faculty_profile`, `verification`, `department`, `refresh_token`[ADD].
- Student/faculty register, OTP send/verify/resend (email adapter), login (student/faculty), admin login, refresh/logout, change password.
- Account status enforcement at login with reason (FR-06).
- `authenticate`, `requireRole` middleware; rate limits.
- Frontend: register, OTP, pending state, login, admin login, guarded routes.
- **DoD:** UC-01/02/03 tests pass; bcrypt verified; blocked login shows reason; role-matrix tests for auth routes.

### Phase 5: Profiles and admin management *(FR-08–11, 35, 47, 48, 54, 55; UC-04, 16, 17, 33)*
- Profile read/update, avatar upload (storage adapter), skills offered/wanted (`skill`, `user_skill`), projects.
- Courses, `course_faculty`; admin course/tutor CRUD; admin users list + suspend/remove/reinstate; ID verification queue approve/reject.
- Admin dashboard (pending counts).
- Public profile serializer (no email/ID).
- **DoD:** Admin can verify a student; verified user reaches dashboard; serializer test proves no PII leak.

### Phase 6: Notes and video upload *(FR-12, 13, 37, FR-G06; UC-05)*
- `resource` model (+ approved `[ADD]` fields); multipart upload with type/size validation + scan hook; storage adapter; "My resources" with status.
- Frontend upload form with course/teacher/semester/section; status chips.
- **DoD:** Upload ends `pending`; invalid file types rejected; pending item never visible in public list.

### Phase 7: Approval, search, ratings *(FR-14, 16, 51, 60, 61, FR-G16; UC-06, 07)*
- Admin approval queue; approve/reject (+reason); uploader notification (basic notifications module starts here).
- Public library with filters/search; detail; view/download logging (`resource_interaction`); download via signed URL.
- Reviews/ratings (after DEC-01); average rating; stars if DEC-02 resolved.
- **DoD:** Full note lifecycle works end-to-end; counts recorded; duplicate policy enforced per DEC-01.

### Phase 8–9: AI assistant + RAG *(FR-27–29, FR-G13–15; UC-11, 12, 18, 34, 35; NFR-03, 20)*
- Week 8: adapters (`llm`, `embeddings`), `resource_chunk` + Atlas Vector index, ingestion job (extract → chunk → embed), index on approval, private-note upload + private index, retrieval with scope filter.
- Week 9: Q&A with citations, summary, quiz; tool registry; AI history; no-context path; prompt-injection guard; rate limits; frontend AI assistant + quiz view.
- Stretch if time: flashcards, viva, exam topics, note checker (same registry).
- **DoD:** Q&A cites sources; "not found" works; cross-user private retrieval test **fails as required**; typical note summary ≤ 15 s; evaluation set run (`09` §9).

### Phase 10: Skill requests and sessions *(FR-21–26, FR-G09, G10, FR-25; UC-08–10, 26)*
- `skill_request`, `volunteer`, `session`, `session_review`, `conversation`, `message`.
- Direct + public requests (minimal feed list for public requests — DEC-19), accept/decline, volunteer, select mentor, propose/confirm session, chat (WebSocket), post-session review.
- **DoD:** Both flows (direct and public) complete to a reviewed session; chat delivery ≤ 2 s locally; only learner can review a completed session.

### Phase 11: Google Meet + notifications *(FR-24, FR-59, FR-G11, G08; UC-10, 27)*
- Google Calendar API integration to create Meet link (DEC-06); notification triggers (see `appflow.md` §9); reminders (DEC-20); real-time notification push.
- **DoD:** Online session shows a valid Meet link; all MVP notification events fire; reminders sent.

### Phase 12: Testing, hardening, release *(all NFRs)*
- Full UC regression; role-matrix suite; security checks (NFR-05–10, 18, 20); load test target 1,000 concurrent (NFR-16); cross-browser/device pass (NFR-11/12); backup/restore check (NFR-15); bug fixing; docs sync; deployment verification; demo data seed.
- **DoD:** MVP checklist (§6) fully ticked.

## 3. Items not scheduled in the proposal timeline (needs your decision)

| Item | FRs | Note |
|---|---|---|
| Global feed (posts, stars, comments, leaderboard) | FR-17–20, 38, 40, 52, FR-G03 | Public skill requests (FR-22) need at least a minimal feed — slot into Phase 10 (DEC-19) |
| Reporting + moderation actions | FR-33, 49, 50, 53; UC-13, 14 | Admin approval is scheduled; reporting is not — suggest Phase 11–12 if time |
| Faculty features | FR-36, 39, 41–45 | PLANNED |
| Admin statistics/oversight | FR-56, 57 | PLANNED |
| Reputation/badges | FR-G04 | Needs DEC-11 |
| Stretch AI + personalised feed | FR-29 (flashcards), 30, G17, G18 | STRETCH |
| Teacher tools | FR-G20 | LATER |

Suggested fallback order if time runs short: reporting → feed/stars/leaderboard → note checker/exam topics → faculty features → statistics.

## 4. Testing strategy

| Level | Scope | Tooling (suggestion) |
|---|---|---|
| Unit | services: state transitions (`01` §8), rule checks | Jest or Vitest |
| Integration | each route: happy path, 401, 403, validation, state conflict | Supertest + test Mongo |
| Role matrix | every row of `04` §2 as a test | table-driven |
| AI | adapters mocked; isolation test; schema validity; timing smoke | mocked `llm`/`embeddings` |
| E2E | UC-01, 03, 05–07, 08–10, 11 happy paths + one failure each | Playwright |
| Non-functional | load (NFR-16), perf (NFR-01–04), security checklist (NFR-05–10) | k6/Artillery, Lighthouse |

## 5. Decisions needed before each phase (blockers)

| Before phase | Resolve |
|---|---|
| 3 | DEC-13 (repo/TS), DEC-16 (admin seed) |
| 4 | DEC-07, 08, 22, 14 (if WS auth starts here) |
| 5 | DEC-03/04 (roles), DEC-09 (metadata fields) |
| 6 | DEC-05 (formats), DEC-09 |
| 7 | DEC-01, 02 |
| 8 | DEC-10, 15, 05 |
| 10 | DEC-19, 23, 12 |
| 11 | DEC-06, 20 |
| 12 | DEC-21 |

## 6. MVP completion checklist (minimum semester deliverable)

- [ ] Registration + email OTP + admin ID verification (FR-01–07, G01, G02)
- [ ] Profiles with skills, admin user/course management (FR-08–11, 35, 48, 54, 55)
- [ ] Notes/video upload → pending → admin approval → library (FR-12–14, 16, 37, 51)
- [ ] Search/filter and rating/review (FR-60, 61, UC-07)
- [ ] RAG AI: Q&A with citations, summary, quiz; private notes isolated (FR-27–29, NFR-20)
- [ ] Skill requests (direct + public), volunteers, mentor selection, sessions, chat, review (FR-21–26)
- [ ] Google Meet link + in-app notifications (FR-24, 59)
- [ ] NFRs verified: security (05–10), responsive (11), performance (01–04), backups (15)
- [ ] Deployed and demo-ready

## 7. Working protocol for the AI agent (per task)
1. Pick a task from the current phase. 2. Read `00` + files named in the task. 3. Check blocking DECs (§5). 4. Implement smallest vertical slice (model → service → route → UI). 5. Write tests (happy + denied + validation). 6. Update docs (`06`, `07`, `01` as needed) and `00` change log. 7. Reference IDs in commit. 8. Stop and ask if a DEC blocks.

## 8. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| RAG takes longer than the 2-week window | MVP miss | Start adapters/ingestion early in Phase 6–7; ship Q&A + summary + quiz first |
| Google Calendar/Meet OAuth complexity | Phase 11 slip | Prototype in Phase 10; fall back to user-supplied link (SRS §3.7, DEC-06) |
| LLM latency vs 15 s (NFR-03) | Poor UX | Pre-indexing, streaming, bounded context, caching |
| Scanned/image-only PDFs not extractable | Empty index | Detect + show message; OCR deferred (DEC-05) |
| Admin review backlog | Library stays empty | Seed approved content for demo; show queue counts on dashboard |
| Scope creep (faculty, feed, analytics) | MVP miss | Enforce priority tags; follow §3 fallback order |
| Free-tier hosting limits (WebSockets, cold starts) | Chat/uptime issues | Verify WS support early (Phase 3); health pings |
| Spec gaps/inconsistencies | Rework | DEC register (`00` §6) answered before each phase |
