# PRD — Skill Bridge (Minimum Deliverable)

> Source: Proposal, SRS §1. Scope tags: see `00-index-and-conventions.md` §5.

## 1. Product summary

Skill Bridge is a **campus-only web platform** for university students and faculty. For this semester it delivers four pillars:

1. **Verified accounts** (university email OTP + admin ID check)
2. **Notes library** (PDF upload → admin approval → browse by course/teacher/semester/section → review)
3. **AI study assistant** using RAG over approved or private notes, with source citations (Q&A, summary, quiz)
4. **Peer skill exchange** (public request → volunteers → learner picks mentor → session → chat → review)

## 2. Problem (short)

| # | Problem |
|---|---|
| 1 | Notes live in Facebook groups, Drive and YouTube; students can't tell if they match their course, teacher, semester or section. |
| 2 | Juniors and seniors rarely collaborate; knowledge stays in friend circles. |
| 3 | No trusted place to teach or learn a skill from a peer. |
| 4 | General AI chatbots don't know our material and can invent answers. |

## 3. Goals (MVP)

1. One verified, campus-only place to find and share notes by course, teacher, semester, section.
2. Grounded AI help (answers cite the source note; says "not found" instead of guessing).
3. Real peer-to-peer teaching with a simple request → session → review loop.
4. Quality and safety through verification and admin approval.

## 4. Users

| Role | Needs |
|---|---|
| Student | Find/share notes, ask AI, learn/teach skills |
| Faculty | Share notes (same upload flow), use AI assistant |
| Admin | Verify IDs, approve notes, manage users and courses |

## 5. Scope

### 5.1 MVP (build this)

| Pillar | Included |
|---|---|
| Accounts | Student + faculty register, email OTP, admin ID approval, login, admin login, refresh/logout, change password, blocked/suspended login shows reason |
| Profile | View/edit name, bio, photo, semester/section; skills offered/wanted; public profile (no email/ID) |
| Notes | **PDF only**; upload → pending → approve/reject (+reason); browse/search/filter; download; 1–5 rating + review; "My notes" with status |
| AI | Private PDF upload; Q&A with citations; summary + easy explanation; MCQ quiz; "not found" path; history |
| Skill exchange | Public skill request; volunteers; learner selects mentor; propose/confirm session (online pasted link or in-person); text chat; mark complete; learner reviews mentor |
| Admin | Dashboard counts; ID verification queue; note approval queue; users list + suspend/block/reinstate; courses + teachers |
| System | In-app notifications; role-based access; deployed and demo-ready |

### 5.2 CUT (not this semester) and how to revive

Listed in suggested **revival order** (first = cheapest/most valuable if time remains).

| # | Cut item | FRs | Revival note |
|---|---|---|---|
| 1 | Flashcards, viva, exam topics, note checker, shorten/expand | FR-29 (flashcards), 30–32, G15 | Add one file each via the AI tool registry (`10`). No route changes. |
| 2 | Google Calendar Meet-link generation | G11 (auto) | `meet` adapter; MVP uses pasted link. |
| 3 | Reports + warn/restrict/block actions | FR-33, 49, 50, 53, G05 | New `report`, `moderation_action` collections. |
| 4 | View/download stats | FR-15, 45, 61 (counts) | Add `resource_interaction`. |
| 5 | Direct skill requests (accept/decline) | FR-21, 23 | Fields `request_type`/`recipient_id` already in schema. |
| 6 | Global feed, comments, stars, leaderboard | FR-17–20, 38, 40, 52, G03 | New `feed_post`, `star`, `comment`. |
| 7 | Reputation score/badges | G04 | Computed from `session_review`. |
| 8 | Faculty extras (classes, seminars, research posts, student search, interest flow) | FR-34, 36, 39, 41–44 | New `class_seminar`, `research_interest`. |
| 9 | Admin statistics, skill-share oversight | FR-56, 57 | Read-only admin pages. |
| 10 | Personalised feed, semantic recommendations, teacher AI tools, analytics | G17, G18, G20 | Reuse embeddings. |
| 11 | Video upload, DOCX/slides/OCR | G06 | Needs transcription/OCR. |
| 12 | Moderator role, alumni role, projects, session reminders, account deletion | G19, FR-11, G08, NFR-19 | — |

## 6. Demo script (this defines "done")

1. Student registers → OTP → sees "ID check pending".
2. Admin logs in (separate panel) → approves the student's ID.
3. Admin adds a course and a teacher.
4. Student uploads a PDF note → status **Pending**.
5. Admin approves → student notified; note visible in library; filter by course/teacher works.
6. Second student downloads and reviews the note.
7. Student opens AI assistant → asks a question about the note → gets an answer **with a citation**; asks something not in the note → gets "not found".
8. Student generates a summary and a quiz from the note.
9. Student A posts a public skill request → Student B volunteers → A selects B.
10. A and B chat, agree a time, B proposes a session with a pasted meeting link → A confirms → one marks complete → A reviews B.
11. Admin suspends a user → login shows the reason.

## 7. Success criteria

- Demo script runs end to end on the deployed app.
- Private notes never appear to other users (isolation test passes).
- Pending/rejected notes never appear in the library or AI index.

## 8. Constraints and assumptions

- Web app, internet required; AI depends on an external API; admins review notes in a timely way; 12-week timeline; 3-person team.
