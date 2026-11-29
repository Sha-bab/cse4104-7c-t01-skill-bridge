# PRD — Skill Bridge

> Source: Proposal, SRS §1. Priority tags: see `00` §5.

## 1. Product summary

Skill Bridge is a **campus-only web platform** for university students and teachers (faculty). It combines:
1. Verified academic communities (university email + institutional ID)
2. An organised library of class notes and videos (by course, teacher, semester, section)
3. Peer-to-peer skill exchange (request → volunteer → session → review)
4. An AI learning assistant using **RAG** over approved course material, with source citations

## 2. Problem

| # | Problem | Detail |
|---|---|---|
| 1 | Scattered, unreliable resources | Notes/videos live in Facebook groups, Messenger, Google Drive, YouTube. Students can't tell if a resource matches their course, teacher, semester, section. |
| 2 | Weak bond between students | Juniors hesitate to ask seniors; seniors hesitate to approach teachers. Knowledge stays inside friend circles. |
| 3 | No structured place to share skills | Skilled students have no trusted platform to teach; learners can't find peer mentors. |
| 4 | Heavy teacher workload | Hard to track progress, prepare material, create assessments. |

**Why a classmate's note matters:** a note for the *same course and teacher* is faster to learn from than random internet videos, and today there is no organised way to find it.

### Why existing options fall short
| Option | Limitation |
|---|---|
| Facebook / Messenger groups | Posts buried, no course/teacher search, no quality control, files lost |
| Google Drive / shared folders | Hard to discover, no ratings, access depends on knowing the right person |
| YouTube / general sites | Not matched to our courses/teachers; too broad or advanced |
| Moodle / Google Classroom | Teacher→student delivery only; no student note sharing, skill exchange, reputation |
| Tutoring/course marketplaces | Paid, not university-tied, no verified campus community |
| General AI chatbots | Don't know our material, can invent answers, can't cite our notes |

### Why AI
Personalised help at any hour · notes → summaries/quizzes/flashcards · highlight important topics and flag unclear/incorrect note parts · semantic discovery · teacher support · **grounded answers via RAG** with citations.

## 3. Goals (Objectives 1–9)

1. Centralised platform for academic collaboration and knowledge sharing
2. Verified registration (institutional email, ID, academic info)
3. Real-identity profiles showing skills offered/wanted
4. Organised library of notes/videos by course, teacher, semester, section
5. Request-based peer teaching (Google Meet or in-person)
6. AI learning assistant with personalised support and generated study material
7. Teacher support: resource preparation, assessments, progress monitoring
8. Rating, review, reputation system rewarding quality
9. Quality and safety via admin approval, reporting, moderation

## 4. Users

| Role | Description | Key needs |
|---|---|---|
| Student | Primary learner/contributor | Find notes, share notes, learn/teach skills, AI study help |
| Faculty | Academic mentor | Share resources, classes/seminars, research-assistance posts, answer queries |
| Admin | Platform manager | Verify users, approve notes, handle reports, manage courses/tutors, monitor |
| Moderator | Note approval + reports (UC diagram; DEC-04) | — |
| Alumni | Mentioned in SRS §1.1 only (DEC-03) | — |

Details: `04-roles-and-permissions.md`.

## 5. Scope

### 5.1 Minimum semester deliverable (`MVP`)
- User registration and verification (email OTP + admin ID verification)
- Notes and video upload with admin approval
- Search and rating
- RAG-based AI assistant: **Q&A, summaries, quizzes**
- Skill requests and session system with **Google Meet** scheduling

### 5.2 `PLANNED` (in SRS scope, after MVP)
Global feed (posts, stars, leaderboard), faculty classes/seminars, research-assistance workflow, reporting UI and moderation actions, exam-topic suggestions, note checker, admin statistics/oversight, view/download statistics UI.

### 5.3 `STRETCH`
Personalised feed ranking · flashcards · viva generation · teacher analytics.

### 5.4 `LATER` (teacher tools)
Analytics on material usage and AI-question topics · AI drafting of quizzes/assessments · student progress overview from quiz results · (UC diagram) slide generation, exam-question generation (CT/Mid/Final), review/edit/export of AI output.

### 5.5 Not in any source document (treat as out of scope unless added)
Native mobile apps (the system is a web app, SRS §3.7), payments/paid tutoring, alumni features (DEC-03).

## 6. Feature modules

| Module | Highlights | FRs |
|---|---|---|
| Auth & accounts | Student/faculty register, OTP, admin ID verification, login, password change, suspend/block | FR-01–07 |
| Profiles | Photo, bio, skills offered/wanted, projects, reputation/badges | FR-08–11, FR-35 |
| Notes & videos | Upload → pending → approval → browse/search/download → rate/review → stats | FR-12–16, 37, 45, 51, 60, 61 |
| Global feed | Posts, stars, leaderboard | FR-17–20, 38, 40, 52 |
| Skill exchange | Direct/public requests, volunteers, mentor selection, chat, sessions, review | FR-21–26 |
| AI assistant | Q&A with citations, summary, quiz, flashcards, viva, exam topics, note checker | FR-27–32 |
| Faculty | Classes/seminars, research assistance, queries | FR-36, 39, 41–44 |
| Admin | Dashboard, users, content moderation, courses/tutors, monitoring | FR-46–57 |
| Safety | Report, block, moderation actions, safe-meeting guidance | FR-33, 50, 53 |
| Notifications | In-app for approvals, requests, interest, sessions, warnings | FR-59 |

## 7. Success criteria (Expected Outcomes)

- A working, **deployed** web app bringing students and teachers into one verified environment
- One place to find/share/download resources by course, teacher, semester
- Junior–senior collaboration and real peer-to-peer teaching
- Personalised AI help **grounded in real course material**
- Teachers prepare materials and observe progress more efficiently (later phase)
- Quality contributions recognised via ratings, reviews, reputation
- Community kept safe through verification, approval, moderation

## 8. Constraints and assumptions
- Web application; requires internet (SRS §3.7)
- AI features depend on an external AI API
- Online sessions depend on external meeting links (see DEC-06)
- Admins must review notes and reports in a timely way
- Timeline: 12 weeks (see `plan.md`)

## 9. Technology summary
MERN + Vite + Tailwind + TanStack Query · Express (TypeScript) · MongoDB Atlas + Vector Search · JWT (refresh) + bcrypt · Cloudinary/S3/R2 · LLM API (ChatGPT/Gemini) · Google Calendar API · Resend/SendGrid/Brevo · Vercel/Netlify + Render/Railway + GitHub Actions. Full detail: `08`.
