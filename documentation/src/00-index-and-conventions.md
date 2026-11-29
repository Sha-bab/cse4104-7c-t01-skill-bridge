# 00 — Index and Conventions

> **Project:** Skill Bridge — An AI-Powered Academic Collaboration and Skill-Sharing Platform
> **Course/Team code:** CSE4104-7C-T01 · **Stack:** MERN (MongoDB, Express, React, Node.js)
> **Doc set version:** 0.1 · **Last updated:** 2026-11-29

This is the **entry point**. Every AI agent session (and every human) reads this file first.

---

## 1. Document map

| File | Purpose | Read when |
|---|---|---|
| `00-index-and-conventions.md` | Index, agent rules, conventions, **open decisions register** | Always, first |
| `01-prd.md` | Product vision, problem, goals, scope, priorities | Starting any feature; scoping |
| `02-plan.md` | Phases, tasks per phase, definition of done, risks | Planning / picking next task |
| `03-architecture-and-project-structure.md` | Stack, layers, folders, env, deployment (replaces separate `trd.md`) | Setup, structure, infra |
| `04-roles-and-permissions.md` | Roles + permission matrix | Auth, RBAC, route guards |
| `05-data-model.md` | Collections, fields, enums, indexes (replaces separate `schema.md`) | Any DB/model work |
| `06-business-rules.md` | Rules, constraints, state machines (`BR-*`) | Writing any service logic |
| `07-api-specification.md` | REST + WebSocket contract | Any backend route or frontend API call |
| `08-functional-requirements.md` | All `FR-*` with priority + derived gaps (`FR-G*`) | Implementing a feature |
| `09-use-cases.md` | `UC-*` flows, pre/post conditions | Writing flows and tests |
| `10-ai-integration-spec.md` | RAG pipeline, AI features, prompts, output schemas | Any AI work |
| `11-appflow.md` | User flows, navigation, state diagrams | Frontend flows, QA |
| `12-design.md` | UI structure, screens, components, responsive/UX rules | Frontend UI work |
| `13-non-functional-requirements.md` | All `NFR-*` with how to meet/verify each | Security, perf, infra work |

---

## 2. Source-of-truth precedence

When documents disagree, resolve in this order:

1. **SRS** (`CSE4104-7C-T01_SRS.pdf`) — requirements, use cases, constraints
2. **ER Diagram** — entity and field names (data model)
3. **Proposal** — tech stack, timeline, minimum deliverable, features not in SRS
4. **Use Case Diagram** — actors and extra use cases not in SRS
5. **System Architecture Diagram** — layer layout

Anything not resolvable by precedence is listed in the **Open Decisions Register** (§6). **Do not silently resolve a DEC item.**

---

## 3. Rules for the AI coding agent

1. **Read order:** this file → the file(s) relevant to the task (see §1) → the specific `FR/BR/UC/NFR` IDs involved.
2. **Never invent** requirements, fields, endpoints, roles, or enum values that are not in these docs. If something is missing, write a *Proposed change* (what, why, which file) and ask before building.
3. **Respect priority tags** (§5). Build `MVP` first. Do not build `STRETCH` or `LATER` unless explicitly asked.
4. **Blocked by a DEC?** If a task depends on an unresolved `DEC-*` item, stop and ask; do not pick a default.
5. **Keep docs and code in sync.** In the same change: schema change → update `06`; endpoint change → update `07`; rule change → update `01`. Add a line to the change log (§7).
6. **Reference IDs** in code comments, test names and commit messages (e.g. `feat(resources): pending status on upload [FR-13, BR-R02]`).
7. **ER field names are fixed.** Use them exactly (snake_case). Additions are listed in `06` marked `[ADD]` and must be approved before use.
8. **Security non-negotiables:** hash passwords with bcrypt (NFR-05); HTTPS only (NFR-06); enforce RBAC server-side on every route (NFR-07); never expose another user's email/ID/private chat/private AI notes (NFR-10, 18, 20); validate every upload (NFR-09).
9. **Modularity (NFR-17):** one folder per domain module; no cross-module imports of internals — go through the module's service.
10. **Every endpoint** gets: input validation, role guard, error handling, and at least one test.
11. **Ask one clear question** when blocked rather than guessing.

---

## 4. Conventions

### 4.1 IDs
| Prefix | Meaning | Defined in |
|---|---|---|
| `FR-xx` | Functional requirement (from SRS) | 02 |
| `FR-Gxx` | Derived/gap requirement (from Proposal / UC diagram / ER; **needs confirmation**) | 02 |
| `NFR-xx` | Non-functional requirement | 03 |
| `UC-xx` | Use case (UC-01–16 from SRS; UC-17+ derived from diagram) | 05 |
| `BR-xxx` | Business rule | 01 |
| `DEC-xx` | Open decision | this file §6 |

### 4.2 Terminology (canonical)
| Term | Meaning | Note |
|---|---|---|
| **Student / User** | Primary learner and contributor | role value `student` |
| **Faculty** | Teacher/academic mentor | role value `faculty`. "Teacher" in the Proposal = Faculty. Use **faculty** in code and DB. |
| **Admin** | Platform manager | role value `admin` |
| **Moderator** | Reviews notes and reports (diagram only; see DEC-04) | role value `moderator` (pending DEC-04) |
| **Resource / Note** | An uploaded study item (note, video, etc.). DB collection: `resource` | "Note" in UI, `resource` in code |
| **Learner / Mentor / Volunteer** | Roles within a skill request | not account roles |
| **Skill request** | A request to learn a skill; `direct` (to a user) or `public` (global feed) | |
| **Session** | A scheduled learning meeting (online or in-person) between learner and mentor | distinct from academic "session" (batch year) |
| **RAG** | Retrieval-Augmented Generation | see 09 |
| **Global feed** | Shared post stream | |

### 4.3 Naming (decided here; change this file first if you disagree)
- **Data fields (DB and API JSON): `snake_case`**, exactly as in the ER diagram. Avoids a mapping layer.
- Variables/functions: `camelCase`. Types/classes/models/React components: `PascalCase`. Files: `kebab-case` (components: `PascalCase.tsx`).
- Collection names: singular, snake_case as in ER (`skill_request`, `resource_review`). Mongoose model names: PascalCase of the same (`SkillRequest`).
- Enum values: lowercase `snake_case` strings.
- Dates: ISO-8601 UTC strings in API; stored as `Date`.
- Language: **TypeScript** for backend (Proposal). Frontend language: see DEC-13.

### 4.4 Quality baseline
- Lint + format (ESLint, Prettier) — recommended, not in sources.
- Tests: unit for services, integration for routes (see `plan.md` §4).
- CI: GitHub Actions (Proposal §5) runs lint, type-check, tests, build.

---

## 5. Priority tags

Derived from the SRS "Delivery Scope and Priorities" and Proposal "Minimum Deliverable". Editable — change here and in `02`.

| Tag | Meaning |
|---|---|
| `MVP` | In the **minimum semester deliverable**: registration + verification; notes/video upload with admin approval; search + rating; RAG assistant with Q&A, summaries, quizzes; skill requests + sessions with Google Meet scheduling |
| `PLANNED` | In SRS scope but not in the minimum deliverable list; build after MVP, subject to prioritisation |
| `STRETCH` | Named stretch in Proposal/SRS: personalised feed ranking, flashcards, viva generation, teacher analytics |
| `LATER` | Later-phase teacher tools (Proposal §4G; extra use cases in the UC diagram) |

---

## 6. Open Decisions Register

Status: `OPEN` until you fill **Decision**. Agents must treat `OPEN` as blocking where noted.

| ID | Question | Why it is open (source conflict / gap) | Blocks | Decision |
|---|---|---|---|---|
| DEC-01 | Duplicate-rating policy (one rating per user per resource? editable? one per completed session?) | SRS constraint says the team must define it before implementation | Resource reviews, session reviews | OPEN |
| DEC-02 | Relationship between **`star`** (feed/leaderboard, FR-18–20) and **`resource_review.star_value`** (rating, FR-26/UC-07) | ER has both; SRS uses "star" for both | Leaderboard, ratings | OPEN |
| DEC-03 | Is an **Alumni** role in scope? | SRS §1.1 mentions alumni; no FR, role, or ER field | Roles, registration | OPEN |
| DEC-04 | Is the **Moderator** role in scope, and what does it do beyond approve notes / handle reports? | Only in the Use Case Diagram; not in SRS roles | Roles, RBAC | OPEN |
| DEC-05 | Allowed upload formats | FR-12: PDF + videos · Proposal: PDF, DOCX, images, slides, videos · NFR-09: PDF/video/image | Upload, text extraction | OPEN |
| DEC-06 | Meet link: generated by platform via Google Calendar API, or supplied by users? | Proposal + diagram: generated · SRS §3.7: user-supplied · FR-24: user proposes link · UC-10: "generated/facilitated" | Sessions | OPEN |
| DEC-07 | How is **faculty** identity verified? | FR-02/UC-02: "any required verification" (undefined); ER has `verification` entity | Faculty registration | OPEN |
| DEC-08 | University email **domain rules** for students/faculty | Not specified | Registration validation | OPEN |
| DEC-09 | Resource metadata: teacher + section | Proposal/SRS: organise by course, teacher, semester, **section**; ER `resource` has only `course_id` | Resource model, filters | OPEN |
| DEC-10 | Are videos text-indexed for RAG (transcription)? | Videos have no text; RAG needs text | AI scope | OPEN (default: **no**, RAG over documents only) |
| DEC-11 | Reputation score formula + badges | Required (Proposal §4A, objective 8) but no ER fields or formula | Profile, mentor ranking | OPEN |
| DEC-12 | Leaderboard: one combined list or separate for students/faculty? | FR-20 (users) vs FR-40 (faculty) | Leaderboard | OPEN |
| DEC-13 | Frontend in TypeScript? Repo layout (monorepo vs two repos)? | Proposal specifies TS for backend only; deploy targets are separate (Vercel/Netlify vs Render/Railway) | Setup | OPEN (proposed: TS + monorepo, see 08) |
| DEC-14 | WebSocket implementation (e.g. Socket.IO vs `ws`) | Diagram says "WebSocket" only | Chat, notifications | OPEN |
| DEC-15 | Default LLM provider and embedding model | Proposal: ChatGPT *or* Gemini; diagram: ChatGPT primary, Gemini optional; embedding model unnamed | AI | OPEN |
| DEC-16 | How are admin/moderator accounts created? | Not specified (no admin registration FR) | Admin bootstrap | OPEN (proposed: seed script) |
| DEC-17 | FR-34 cross-reference error | SRS FR-34 cites "FR-48"; research post is FR-42/FR-43 | — | **RESOLVED in this doc set:** FR-34 refers to FR-42/FR-43 |
| DEC-18 | Teacher AI tools in the UC diagram (generate slides, generate exam questions CT/Mid/Final, review/edit/export AI output, provide lectures to AI, view student progress) | Not in SRS FRs; Proposal §4G calls teacher tools "later phase" | Faculty AI | **Tagged `LATER`** unless you change it |
| DEC-19 | Global feed has no phase in the timeline | FR-22 (public skill request) needs a feed | Skill requests | OPEN (minimal feed needed with Phase 9) |
| DEC-20 | Session reminders: mechanism and timing | Proposal 4F lists reminders; no spec | Notifications | OPEN |
| DEC-21 | Account deletion (NFR-19): hard delete vs anonymise | Not specified | Privacy | OPEN |
| DEC-22 | What can a **pending-verification** account do? | UC-01/UC-02 say access "according to verification status" | Auth guards | OPEN |
| DEC-23 | Who marks a session **completed**? | FR-26 requires "completed" status; no actor defined | Sessions | OPEN |
| DEC-24 | "Consent/privacy settings" for sharing student email with faculty | UC-15 mentions it; no definition | Research interest | OPEN |

---

## 7. Change log

| Date | File | Change |
|---|---|---|
| 2026-11-29 | all | v0.1 initial documentation set |
