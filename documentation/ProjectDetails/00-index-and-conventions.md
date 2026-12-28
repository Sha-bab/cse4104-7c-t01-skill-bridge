# 00 — Index and Conventions

> **Project:** Skill Bridge — AI-Powered Academic Collaboration and Skill-Sharing Platform
> **Team:** CSE4104-7C-T01 · **Stack:** MERN + TypeScript
> **Doc set version:** 0.3 (**MVP-only scope cut**) · **Last updated:** 2026-12-24

This is the **entry point**. Every AI agent session (and every human) reads this file first.

**Scope rule:** these docs describe only the **minimum semester deliverable**. Anything in the SRS/Proposal that is not listed here is intentionally **CUT** (see `01-prd.md` §5). Do not build CUT items unless the team revives them.

---

## 1. Document map

| File | Purpose | Read when |
|---|---|---|
| `00-index-and-conventions.md` | Index, agent rules, conventions, decisions | Always, first |
| `01-prd.md` | Vision, MVP scope, **cut list**, demo script | Scoping |
| `02-plan.md` | 12-week plan, DoD, risks, fallback order | Picking next task |
| `03-architecture-and-project-structure.md` | Stack, modules, adapters, env, deploy | Setup, structure |
| `04-roles-and-permissions.md` | 3 roles + permission matrix | Auth, RBAC |
| `05-data-model.md` | 22 collections, fields, indexes | Any DB work |
| `06-business-rules.md` | `BR-*` rules + state machines | Any service logic |
| `07-api-specification.md` | REST + WebSocket contract | Any route / API call |
| `08-functional-requirements.md` | MVP `FR-*` list + cut FRs | Implementing a feature |
| `09-use-cases.md` | MVP `UC-*` flows | Flows and tests |
| `10-ai-integration-spec.md` | RAG pipeline, Q&A / summary / quiz | Any AI work |
| `11-appflow.md` | User flows, state diagrams | Frontend flows, QA |
| `12-design.md` | MVP screens, components, UX rules | Frontend UI |
| `13-non-functional-requirements.md` | `NFR-*` with MVP verification level | Security, perf, infra |

---

## 2. Source-of-truth precedence

1. **This doc set's scope cut** (what is MVP vs CUT) — overrides all below on *scope only*
2. **SRS** — requirements wording, use cases, constraints
3. **ER Diagram** — entity and field names
4. **Proposal** — stack, timeline
5. **Use Case Diagram / Architecture Diagram**

> Note for the project report: cut items are still in the SRS. State in the report that they are deferred, not dropped from the vision.

---

## 3. Rules for the AI coding agent

1. **Read order:** this file → files relevant to the task → the specific `FR/BR/UC/NFR` IDs.
2. **Never invent** requirements, fields, endpoints, roles or enum values not in these docs. If something is missing, write a *Proposed change* and ask.
3. **Build MVP only.** Never build anything tagged `CUT`.
4. **Keep docs and code in sync.** Schema change → `05`; endpoint change → `07`; rule change → `06`. Add a line to the change log (§7).
5. **Reference IDs** in code comments, tests and commits (e.g. `feat(resources): pending on upload [FR-13, BR-R01]`).
6. **ER field names are fixed** (snake_case). Additions are marked `[ADD]` in `05` and need approval first.
7. **Security non-negotiables:** bcrypt passwords; HTTPS; server-side RBAC on every route; never expose another user's email / institutional ID / private chat / private AI notes; validate every upload.
8. **Modularity:** one folder per domain module; cross-module calls go through the other module's **service**, never its model.
9. **Every endpoint** gets validation, a role guard, error handling and at least one test.
10. **Ask one clear question** when blocked rather than guessing.

---

## 4. Conventions

### 4.1 IDs
| Prefix | Meaning | File |
|---|---|---|
| `FR-xx` / `FR-Gxx` | Functional requirement (SRS / derived) | 08 |
| `NFR-xx` | Non-functional requirement | 13 |
| `UC-xx` | Use case | 09 |
| `BR-xxx` | Business rule (IDs stable; gaps = cut rules) | 06 |
| `DEC-xx` | Decision | this file §6 |

### 4.2 Terminology
| Term | Meaning |
|---|---|
| Student / Faculty / Admin | The only 3 account roles (`student`, `faculty`, `admin`). "Teacher" = Faculty. |
| Resource / Note | An uploaded PDF. DB collection `resource`; "Note" in the UI. |
| Learner / Mentor / Volunteer | Roles *within* a skill request, not account roles. |
| Skill request | A **public** request to learn a skill. |
| Session | A scheduled learner–mentor meeting (online link or in person). |
| RAG | Retrieval-Augmented Generation. |

### 4.3 Naming
- DB and API JSON fields: `snake_case`, exactly as in the ER.
- Variables/functions `camelCase`; types/models/components `PascalCase`; files `kebab-case` (components `PascalCase.tsx`).
- Collections: singular snake_case. Enum values: lowercase snake_case. Dates: ISO-8601 UTC.
- TypeScript on both client and server.

---

## 5. Priority tags

| Tag | Meaning |
|---|---|
| `MVP` | Must be built and demoed this semester. |
| `CUT` | Not built this semester. Documented in `01-prd.md` §5 with a revival path. |

---

## 6. Decisions

All decisions below are **proposed defaults for the lean MVP**. Edit the Decision column if the team disagrees, then update the affected files.

| ID | Topic | Decision |
|---|---|---|
| DEC-01 | Duplicate ratings | One review per user per resource (editable); one review per completed session; uploader cannot review own resource. |
| DEC-02 | Star vs review | Stars/leaderboard are **CUT**. `resource_review.star_value` is the only rating. |
| DEC-03 | Alumni | Out of scope. |
| DEC-04 | Moderator | Out of scope. Admin does all moderation. |
| DEC-05 | Upload formats | **PDF only**, max `MAX_UPLOAD_MB` (default 20). |
| DEC-06 | Meet link | **User pastes** a meeting link (allowed by SRS §3.7). Google Calendar generation = stretch. |
| DEC-07 | Faculty verification | Same as students: email OTP + admin approval queue. |
| DEC-08 | Email domains | Enforced via `ALLOWED_EMAIL_DOMAINS` env list. **Team must supply the real university domain(s).** |
| DEC-09 | Resource metadata | `course_id` (gives department + semester), `faculty_id` (verified faculty teacher linked to course, optional), `section` (optional). |
| DEC-10 | Video / RAG over video | Videos are **CUT**. |
| DEC-11 | Reputation / badges | **CUT.** Mentor profile shows average session rating + count (computed). |
| DEC-12 | Leaderboard | **CUT.** |
| DEC-13 | Repo / language | TypeScript for client + server; monorepo. |
| DEC-14 | WebSocket | Socket.IO. |
| DEC-15 | LLM / embeddings | Gemini API (`gemini-3.5-flash` chat + `gemini-embedding-001` at `EMBEDDING_DIM=768`) via plain HTTP (`lib/geminiHttp.ts`, `lib/llm.ts`, `lib/embeddings.ts`). |
| DEC-16 | Admin accounts | Created by a seed script only. |
| DEC-17 | FR-34 cross-ref | Moot (FR-34 is CUT). |
| DEC-18 | Teacher AI tools | **CUT.** |
| DEC-19 | Global feed | **CUT.** Public skill requests appear on an "Open requests" page. |
| DEC-20 | Session reminders | **CUT.** |
| DEC-21 | Account deletion | **Deferred.** NFR-19 is a documented gap for this semester. |
| DEC-22 | Pending accounts | Can log in; may only see verification-status page, edit profile, change password. Everything else returns `NOT_VERIFIED`. |
| DEC-23 | Session completion | Either participant may mark a **scheduled** session `completed` (no separate propose/confirm step). Only the learner may review. |
| DEC-24 | Research-interest consent | Moot (feature CUT). |
| DEC-25 | Teachers as faculty users | `CourseFaculty` links verified `faculty` users (`course_id`, `faculty_id`); `teacher_name` is not used in MVP. |
| DEC-26 | Frontend layout | `client/src/{pages,components,context,services}`; no `features/` folders, no TanStack Query (plain axios + component state). |
| DEC-27 | Frontend auth | Access token in memory only; one shared refresh call (the refresh cookie rotates); Socket.IO reads the current token and refreshes once on connect error. |
| DEC-28 | Protected files | PDFs and avatars are fetched as blobs with the Bearer token (`openPdf`, `Avatar`); no plain download links. |
| DEC-29 | Frontend design source | `12-design.md` (token and component guideline) plus the HTML prototypes in `skill_bridge_*/code.html`. Primary buttons use `bridge-deep` and danger text `#B91C1C` for WCAG AA. |

---

## 7. Change log

| Date | File | Change |
|---|---|---|
| 2026-11-29 | all | v0.1 initial doc set |
| 2026-12-02 | all | v0.2 scope cut to minimum deliverable: feed, stars, leaderboard, direct requests, faculty extras, reports, moderator, video, flashcards/viva/exam topics/note checker, reputation, view/download stats removed |
| 2026-12-04 | `00`–`13`, `srs.md` | Synced docs with implemented MVP backend (env vars, `User` fields, GridFS storage, faculty-user teachers, AI/RAG setup, direct-scheduled sessions, `declined` volunteers, pair conversations) |
| 2026-12-24 | `00`, `01`, `03`, `04`, `12` | Synced docs with the built frontend: structure (03 §6), DEC-26–29, new design guideline (12), session flow wording (01, 11) |
