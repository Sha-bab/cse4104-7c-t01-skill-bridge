# Plan (MVP)

> 12-week timeline from Proposal §6, re-scoped to the minimum deliverable. Scope: `01-prd.md`. Decisions: `00-index-and-conventions.md` §6.

## 1. Phase overview

| Phase | Week | Focus | Status |
|---|---|---|---|
| 1 | 1 | Team formation, planning | ☐ |
| 2 | 2 | Requirements, this doc set, confirm decisions | ☐ |
| 3 | 3 | Environment setup, CI, deploy "hello" | ☐ |
| 4 | 4 | Registration, OTP, login, admin login | ☐ |
| 5 | 5 | Profiles, skills, admin: verifications, users, courses/teachers | ☐ |
| 6 | 6 | Note upload (PDF), My notes; **start AI adapter spike** | ☐ |
| 7 | 7 | Approval queue, library/filters, download, reviews, notifications (basic) | ☐ |
| 8 | 8 | RAG ingestion + retrieval, private upload | ☐ |
| 9 | 9 | Q&A with citations, summary, quiz, AI UI | ☐ |
| 10 | 10 | Skill requests, volunteers, mentor selection, sessions | ☐ |
| 11 | 11 | Chat (WebSocket), session notifications, session review | ☐ |
| 12 | 12 | Testing, hardening, deploy, demo data | ☐ |

## 2. Phase detail

### Phase 2: Planning
- Confirm `00` §6 decisions; get the real **university email domain(s)** (DEC-08); approve `[ADD]` fields in `05` §4.
- **DoD:** decisions confirmed; `.env.example` agreed.

### Phase 3: Setup *(NFR-06, 14, 17)*
- Monorepo, TS, ESLint/Prettier, `.env.example`.
- Express skeleton: error handler, response envelope, validation, logger, `/health`.
- Mongo Atlas connection; seed script: departments + first admin (DEC-16).
- React + Vite + Tailwind + Router + TanStack Query; API client; route guards; separate admin route tree.
- Adapter interfaces (`03` §5); GitHub Actions CI; deploy hello-world to both hosts; **verify WebSocket works on the chosen backend host**.
- **DoD:** CI green; both apps deployed; `/health` reachable.

### Phase 4: Auth *(FR-01–07, 46, G01 (submit), G02; UC-01–03)*
- Models: `User` (with `is_email_verified`, `verification_status`, `restriction_reason`, `verification_reject_reason`, `refresh_token_hash`), `Profile`, `FacultyProfile`, `Verification`, `Department`.
- Student/faculty register, OTP send/verify/resend, login, admin login, refresh/logout, change password; block/suspend check with reason.
- `authenticate`, `requireRole`, `requireVerified` middleware; rate limits.
- **DoD:** UC-01/02/03 tests pass; bcrypt verified; blocked login shows reason; pending users get `NOT_VERIFIED` on protected routes.

### Phase 5: Profiles and admin *(FR-08–10, 35, 47, 48, 54, 55, G01, G12; UC-04, 16, 17, 33)*
- Profile read/update, avatar, skills offered/wanted; public profile serializer (no email/ID).
- Courses + `CourseFaculty` (verified `faculty` users); admin course CRUD + assign/remove teachers; ID verification approve/reject; users list + suspend/block/reinstate; dashboard counts.
- **DoD:** admin verifies a student; verified user reaches dashboard; serializer test proves no PII leak.

### Phase 6: Notes upload *(FR-12, 13, 37; UC-05)*
- `Resource` model; multipart PDF upload (`lib/storage.ts` GridFS) with MIME + magic-byte + size checks; My notes with status chips.
- **Spike (parallel):** `llm` + `embeddings` adapters, one PDF → text → chunks → vectors → one `$vectorSearch` query.
- **DoD:** upload ends `pending`; non-PDF rejected; pending never visible in library.

### Phase 7: Approval, library, reviews *(FR-14, 16, 51, 60; UC-06, 07)*
- Admin approval queue (reject needs reason); uploader notification (notifications module starts here).
- Library with filters (course, teacher, department, semester, section, `q`); detail; download via signed URL.
- Reviews (one per user per resource, editable); average rating.
- **DoD:** full note lifecycle end to end; duplicate-review rule enforced.

### Phase 8: RAG foundations *(FR-G14, NFR-20; UC-34)*
- `NoteChunk` (`notechunks` collection) + Atlas Vector Index (`note_chunks_vector_index`, 768 dims); ingestion job (`ai.indexing.ts`: extract → chunk → embed) on approval and on private upload; `index_status`; retrieval with mandatory scope filter (`AI_MIN_SCORE`).
- **DoD:** approved note becomes searchable by vector; cross-user private retrieval test **fails as required**.

### Phase 9: AI features *(FR-27–29, G13; UC-11, 12, 18)*
- Q&A with citations + no-context path; summary; quiz; tool registry; AI history; prompt-injection guard; per-user rate limit; AI UI + quiz view.
- **DoD:** answers cite sources; "not found" works; summary ≤ 15 s on a typical note; evaluation set run (`10` §9).

### Phase 10: Skill exchange *(FR-22, 24, G09, G10; UC-08–10)*
- `Skill`, `SkillRequest`, `Volunteer`, `Session`; open-requests page; volunteer/withdraw; select mentor (unpicked volunteers marked `declined`); create `scheduled` session directly (no propose/confirm step), edit, complete, cancel (pasted link or location).
- **DoD:** request → volunteer → select → scheduled session works; only learner can select; no self-volunteer.

### Phase 11: Chat, notifications, reviews *(FR-25, 26, 59; UC-10, 26, 27)*
- `conversation`, `message`; Socket.IO gateway; auto-create conversation on mentor selection; notification push; mark complete; `session_review`.
- **DoD:** chat delivery ≤ 2 s locally; only learner reviews a completed session; all MVP notification events fire.

### Phase 12: Hardening and release *(all NFRs)*
- Regression of demo script (`01` §6); role-matrix suite; security checks; smoke load test; cross-browser pass; backup check; seed demo data (approved notes!); docs sync.
- **DoD:** MVP checklist (§5) fully ticked.

## 3. Suggested split (3 people)

| Person | Primary ownership |
|---|---|
| Shabab Sayem | Setup/CI/deploy, auth, admin panel, notifications |
| Afifah Tasnova | Notes library, reviews, skill exchange + sessions UI |
| Maksudul Hassan Pranto | AI/RAG (adapters, ingestion, Q&A, quiz), chat |

Everyone writes tests for what they own. Review each other's PRs.

## 4. Fallback order if time runs short

Drop in this order (top first). **Never drop Q&A with citations or the notes lifecycle.**

1. Quiz → keep Q&A + summary
2. Chat → after mentor selection, show a "message via" note and rely on the pasted meeting link / in-person agreement
3. Avatar upload, skills "wanted"
4. Session reschedule (cancel + re-propose instead)

## 5. MVP completion checklist

- [ ] Register + OTP + admin ID approval; blocked login shows reason
- [ ] Profiles with skills; admin users/courses/teachers
- [ ] PDF upload → pending → approve/reject → library → download
- [ ] Filters/search and reviews
- [ ] RAG: Q&A with citations, summary, quiz; private notes isolated
- [ ] Public request → volunteers → select mentor → session → chat → review
- [ ] In-app notifications
- [ ] NFR checks per `13` (security, responsive, performance smoke)
- [ ] Deployed; demo data seeded; demo script passes

## 6. Testing strategy

| Level | Scope | Tooling |
|---|---|---|
| Unit | State transitions (`06` §8), rule checks | Vitest/Jest |
| Integration | Each route: happy, 401, 403, validation, state conflict | Supertest + test Mongo |
| Role matrix | Rows of `04` §2 | Table-driven |
| AI | Mocked adapters; isolation test; schema validity; timing smoke | Mocks + 1 real smoke |
| E2E | Demo script steps | Playwright (optional) |

## 7. Agent working protocol (per task)
1. Pick a task from the current phase. 2. Read `00` + files named. 3. Implement the smallest vertical slice (model → service → route → UI). 4. Tests (happy + denied + validation). 5. Update docs + change log. 6. Reference IDs in commits. 7. Stop and ask if blocked.

## 8. Risks

| Risk | Mitigation |
|---|---|
| RAG overruns its 2 weeks | Adapter spike in week 6; ship Q&A + summary first, quiz last |
| Empty library at demo | Seed approved notes; show queue counts on admin dashboard |
| Scanned/image-only PDFs | Detect, set `index_status: failed`, show clear message |
| LLM latency vs 15 s | Pre-index, bounded context, timeout + one retry, stream Q&A |
| Free-tier hosting (cold starts, WebSockets) | Verify WS in Phase 3; health pings |
| Scope creep | Anything not in `01` §5.1 is CUT; revive only in the §5.2 order |
| Missing university email domain | Get it in Phase 2 (DEC-08) |
