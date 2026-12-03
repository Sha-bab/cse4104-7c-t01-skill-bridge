# Software Requirements Specification (MVP Revision)

**Project:** Skill Bridge: An AI-Powered Academic Collaboration and Skill-Sharing Platform
**Team:** CSE4104-7C-T01 (Section 7C) · **Stack:** MERN + TypeScript
**Version:** 2.0 (minimum semester deliverable) · **Date:** 2026-12-02

> This revision narrows the original SRS to the minimum semester deliverable. Requirement IDs (`FR-xx`, `NFR-xx`, `UC-xx`) are kept from the original SRS so they stay traceable. Requirements added during consolidation use `FR-Gxx`. Items not built this semester are listed in §9 as **Deferred**, not dropped from the long-term vision.

---

## 1. Introduction

### 1.1 Project overview
Skill Bridge is a campus-only web platform where students and faculty share course notes, get AI study help grounded in those notes, and teach skills to each other. Every member is verified through a university email and an institutional ID checked by an administrator.

Study material is currently scattered across Facebook groups, Google Drive and YouTube, and students lack a trusted place to teach and learn skills. Skill Bridge brings organised notes, peer mentoring and an AI assistant into one verified community.

The AI assistant uses Retrieval-Augmented Generation (RAG) to answer questions from approved or privately uploaded notes, with source citations, and to generate summaries and quizzes.

### 1.2 Problem statement

| # | Problem |
|---|---|
| 1 | Lecture notes and videos are scattered, and students cannot tell whether a resource matches their course, teacher, semester or section. |
| 2 | Juniors and seniors rarely collaborate; useful knowledge stays inside small friend circles. |
| 3 | Students have no trusted platform to teach a skill, and learners struggle to find a peer mentor. |
| 4 | General AI chatbots do not know the course material, can invent answers and cannot cite a trusted source. |

### 1.3 Objectives (MVP)

1. Provide one verified, campus-only platform for sharing and discovering notes.
2. Implement verified registration using institutional email and institutional ID.
3. Provide real-identity profiles showing skills offered and wanted.
4. Provide an organised library of PDF notes by course, teacher, semester and section.
5. Enable request-based peer teaching with online (pasted link) or in-person sessions.
6. Provide an AI assistant that answers from notes with citations and generates summaries and quizzes.
7. Maintain content quality and safety through admin approval and account moderation.

### 1.4 Scope

**In scope (MVP):**
- Registration, email OTP, admin ID verification, login, profiles, role-based access for students, faculty and administrators.
- PDF note upload, admin approval, search/filter, download, ratings and reviews.
- RAG-based AI assistant: source-grounded Q&A, summary, MCQ quiz; private note upload.
- Peer skill exchange: public requests, volunteers, mentor selection, sessions, text chat, post-session review.
- Admin: dashboard, ID verification, note approval, user management, courses and teachers.
- In-app notifications.

**Out of scope this semester:** see §9.

### 1.5 Definitions

| Term | Meaning |
|---|---|
| Resource / Note | An uploaded PDF study document |
| Learner / Mentor / Volunteer | Roles within a skill request |
| Session | A scheduled learner–mentor meeting |
| RAG | Retrieval-Augmented Generation |
| Pending / Approved / Rejected | Approval states of a resource |

---

## 2. Functional Requirements

### 2.1 Authentication and account management (all roles)

| ID | Requirement |
|---|---|
| FR-01 | A student can register with name, university email, student ID, password, department, semester and section. |
| FR-02 | A faculty member can register with name, university email, password and department, and provide expertise and achievements. |
| FR-03 | Users can log in using student ID or email and password. |
| FR-04 | Faculty members can log in using email and password. |
| FR-05 | Admins can log in only through the separate admin panel using admin email and password. |
| FR-06 | The system shall prevent suspended or blocked accounts from logging in and display the reason. |
| FR-07 | Users can change their password after verifying the current password. |
| FR-G01 | An admin can approve or reject the institutional-ID verification of new student and faculty accounts, with a reason on rejection. |
| FR-G02 | The system verifies email ownership with a one-time code that expires, can be resent, and has an attempt limit. |

### 2.2 Student and faculty functions

**Dashboard and profile**

| ID | Requirement |
|---|---|
| FR-08 | Users can view a dashboard showing their notes, skill requests and notifications. |
| FR-09 | Users can update their name, "About" section, profile picture and password. |
| FR-10 | Students can list the skills they can offer. |
| FR-G12 | Students can list the skills they want to learn. |
| FR-35 | Faculty can create and update their profile: department, expertise and achievements. |

**Note sharing**

| ID | Requirement |
|---|---|
| FR-12 | Users can upload a note as a PDF file, with title, course and optional teacher and section. |
| FR-13 | Uploaded notes remain Pending and are published only after admin approval. |
| FR-14 | Users are notified when their note is approved or rejected, with the reason for rejection. |
| FR-16 | Users can download approved notes. |
| FR-37 | Faculty can share notes through the same upload flow. |
| FR-60 | Users can search and filter notes by course, course code, teacher, department, semester and section. |
| FR-G16 | Users can rate (1–5) and review an approved note; one review per user per note, editable; uploaders cannot review their own note. |

**Peer-to-peer skill exchange (students only)**

| ID | Requirement |
|---|---|
| FR-22 | A student can post a public skill request describing what they want to learn; it appears on an "Open requests" page. |
| FR-G09 | Any other student can volunteer for an open request; several students can volunteer. |
| FR-G10 | The learner can view volunteer profiles and select exactly one mentor. |
| FR-24 | The learner or mentor can propose a session with date, time, mode (online or in person) and a pasted meeting link or location; the other party confirms. |
| FR-25 | The learner and selected mentor can exchange text messages in real time. |
| FR-26 | After a session is completed, the learner can rate (1–5) and review the mentor. |

**AI-powered learning assistance**

| ID | Requirement |
|---|---|
| FR-27 | Users can upload their own PDF note privately and ask the AI assistant questions about it. |
| FR-G13 | Users can ask questions about an approved note and receive an answer with source citations. |
| FR-G14 | The system extracts text from approved and private notes and indexes it for retrieval. |
| FR-28 | The AI assistant can generate a summary and an easy explanation of a note. |
| FR-29 | The AI assistant can generate multiple-choice quizzes with answers and explanations from a note. |

### 2.3 Admin functions

| ID | Requirement |
|---|---|
| FR-46 | Admins can access the admin panel through a separate login. |
| FR-47 | Admins can view a dashboard of pending ID verifications, pending notes and user counts. |
| FR-48 | Admins can view users and faculty, and suspend, block or reinstate accounts with a reason. |
| FR-51 | Admins must review and approve a note before publication, and can reject it with a reason. |
| FR-54 | Admins can add and edit courses. |
| FR-55 | Admins can add teachers against courses; a teacher may exist without a user account. |

### 2.4 General system functions

| ID | Requirement |
|---|---|
| FR-58 | The system stores all user, note, review, request, session, chat and AI data in a database. |
| FR-59 | The system sends in-app notifications for verification and note decisions, volunteers, mentor selection, session updates, chat messages and account status changes. |

---

## 3. Non-Functional Requirements

### 3.1 Performance
| ID | Requirement |
|---|---|
| NFR-01 | Pages should load within 3 seconds under normal load. |
| NFR-02 | Standard API requests should respond within 2 seconds. |
| NFR-03 | AI responses (summary, quiz, answer) should be returned within 15 seconds for notes of typical length. |
| NFR-04 | Chat messages should be delivered within 2 seconds. |

### 3.2 Security
| ID | Requirement |
|---|---|
| NFR-05 | Passwords must be securely hashed and never stored in plain text. |
| NFR-06 | Client–server communication must use HTTPS. |
| NFR-07 | Role-based access control must prevent users from accessing faculty or admin functions and faculty from accessing admin functions. |
| NFR-08 | The admin panel must be separately protected, and sessions must expire after inactivity. |
| NFR-09 | Uploaded files must be validated for type (PDF) by MIME type and file signature, and for size, with sanitised names. *(Malware scanning is deferred.)* |
| NFR-10 | Private chats must be visible only to the two participants. |

### 3.3 Usability and compatibility
| ID | Requirement |
|---|---|
| NFR-11 | The interface must be responsive on desktop, tablet and mobile browsers. |
| NFR-12 | The system should work on recent versions of Chrome, Firefox, Edge and Safari. |
| NFR-13 | A new user should be able to upload a note or post a skill request without training. |

### 3.4 Reliability and availability
| ID | Requirement |
|---|---|
| NFR-14 | The system should target high availability (goal: 99%); measured uptime on free-tier hosting will be reported. |
| NFR-15 | The database and uploaded files shall be backed up regularly, using the backup facilities available on the chosen hosting tiers. |

### 3.5 Scalability and maintainability
| ID | Requirement |
|---|---|
| NFR-16 | The architecture shall be stateless and horizontally scalable toward 1,000 concurrent users; a smaller-scale load test will be reported this semester. |
| NFR-17 | The code shall be modular so new features (for example new AI tools) can be added without changing existing modules. |

### 3.6 Privacy
| ID | Requirement |
|---|---|
| NFR-18 | Email and institutional ID shall never be shown to other users. |
| NFR-20 | Notes uploaded privately to the AI assistant shall be used only to serve the uploading user and never shown to others or added to the shared index. |

### 3.7 Constraints and assumptions
- The system is a web application and requires an internet connection.
- AI features depend on an external AI service/API.
- Online sessions use meeting links pasted by users.
- Admins are responsible for timely review of notes and ID verifications.

---

## 4. User Roles

### 4.1 Admin
Platform manager. Logs in through the admin panel only; accounts are created by a seed script. Verifies IDs, approves or rejects notes, manages users (suspend, block, reinstate), and manages courses and teachers.

### 4.2 Student
Primary learner and contributor. Registers and maintains a profile with skills; uploads and reviews notes; uses the AI assistant; posts requests, volunteers, and takes part in sessions and chat.

### 4.3 Faculty
Academic mentor. Registers and maintains a profile; uploads notes; uses the AI assistant. Faculty do not take part in skill exchange in this release.

---

## 5. Use Cases

**Precondition for all use cases except UC-01/02:** the actor has an active, verified account with the required role.

| ID | Use case | Actor | Main flow | System response / postcondition |
|---|---|---|---|---|
| UC-01 | Student registration and verification | Student | Enter details; submit; enter emailed OTP | Account created as email-verified; ID verification pending until admin decision |
| UC-02 | Faculty registration | Faculty | Enter details, expertise, achievements; enter OTP | Faculty account created; ID verification pending |
| UC-03 | Secure login | Student / Faculty / Admin | Open login page; enter credentials | Valid → role dashboard; blocked or suspended → denied with reason |
| UC-04 | Update profile | Student / Faculty | Edit permitted fields, skills; save | Changes saved; public view hides email and ID |
| UC-05 | Submit note | Student / Faculty | Select PDF; enter title, course, optional teacher/section; submit | Stored as Pending; added to admin queue; not public |
| UC-06 | Approve or reject note | Admin | Open queue; review; approve or reject with reason | Decision recorded; approved note indexed for AI; uploader notified |
| UC-07 | Browse, download and review note | Student / Faculty | Search/filter; open; download; rate and review | Approved notes only; single review per user stored |
| UC-08 | Create skill request | Student | Choose skill; describe; submit | Open request listed on Open requests page |
| UC-09 | Volunteer and select mentor | Student | Volunteer; learner views profiles; selects one | Learner notified of volunteers; mentor notified; chat opens |
| UC-10 | Arrange and complete session | Learner / Mentor | Chat; propose time and mode; other confirms; either marks complete; learner reviews | Session history and mentor rating stored |
| UC-11 | Ask AI about a note | Student / Faculty | Select approved note or upload private PDF; ask question | Answer with citations, or "not found"; saved to private history |
| UC-12 | Generate summary and quiz | Student / Faculty | Select note; choose summary or quiz | Schema-valid output displayed and stored |
| UC-16 | Manage courses and teachers | Admin | Add or edit course; add teacher names | Course and teacher data available for note categorisation |
| UC-17 | Verify institutional ID | Admin | Review queue; approve or reject with reason | Account becomes verified or rejected; user notified |
| UC-26 | Chat | Learner / Mentor | Open conversation; send and receive messages | Messages persisted and delivered in real time |
| UC-27 | View notifications | Any user | Open notification list; mark read | Read state updated |
| UC-33 | Manage users | Admin | Search users; suspend, block or reinstate with reason | Account status updated; user notified |

---

## 6. Data Entities

| Entity | Representative information |
|---|---|
| Department | Name, code |
| User account | Name, email, institutional ID, password hash, role, verification status, account status and reason |
| Profile / Faculty profile | Department, photo, bio, semester, section; expertise, achievements |
| Verification | Type (email OTP, institutional ID), hashed OTP, status, expiry, admin decision |
| Course / Teacher | Course code and name, department, semester; teacher name, optional faculty account |
| Skill / User skill | Skill name and category; offered or wanted, proficiency |
| Resource (Note) | Uploader, title, course, teacher, section, file reference, approval status, rejection reason, index status |
| Resource review | Reviewer, rating, text |
| AI interaction / output / chunk | User, source, prompt, response, citations; indexed text chunks with embeddings and scope |
| Skill request / Volunteer | Learner, skill, description, status, selected mentor; volunteer and status |
| Session / Session review | Participants, mode, time, link or location, status; rating and text |
| Conversation / Message | Two participants; sender, text, time |
| Notification | Recipient, type, related item, read flag |
| Refresh token | User, token hash, expiry, revoked |

### Constraints
- Only authenticated, verified users may access protected features.
- Administrative functions are available only to administrators.
- Only approved notes appear in the library and the shared AI index.
- A resource's approval state is one of Pending, Approved, Rejected.
- A user has at most one review per resource; a session has at most one review.
- A skill request may receive multiple volunteers; the learner selects exactly one mentor.
- Only the learner may review a session, and only after it is completed.
- Private AI notes remain private and are never added to the shared index.
- AI answers must come from the supplied notes; when no relevant content is found the AI says so rather than answering from general knowledge.

---

## 7. Delivery Scope and Priorities

All requirements in §2 and §3 form the minimum semester deliverable. If time runs short, features are dropped in this order: quiz generation, real-time chat, avatar upload and "skills wanted", session rescheduling. Source-grounded Q&A and the note lifecycle (upload, approval, library) are never dropped.

---

## 8. Acceptance Criteria (demo)

1. A student registers, verifies email by OTP, and sees "ID check pending".
2. An admin approves the student's ID through the admin panel.
3. An admin adds a course and a teacher.
4. A student uploads a PDF and sees it as Pending.
5. An admin approves it; the uploader is notified and the note appears in the library with working filters.
6. A second student downloads and reviews the note.
7. A student asks the AI a question about the note and receives a cited answer; an out-of-note question returns "not found".
8. A student generates a summary and a quiz.
9. One student posts a request, another volunteers, the learner selects the mentor.
10. They chat, confirm a session with a pasted link, mark it complete, and the learner reviews the mentor.
11. An admin suspends a user; that user's next login shows the reason.
12. A second user cannot retrieve another user's private AI note.

---

## 9. Deferred Requirements (not built this semester)

| Area | Original requirements |
|---|---|
| Video upload and DOCX/slides | FR-12 (videos) |
| Project links on profile | FR-11 |
| View/download statistics | FR-15, FR-45, FR-61 (counters) |
| Global feed, comments, stars, leaderboard | FR-17–FR-20, FR-38, FR-40, FR-52 |
| Direct skill requests and accept/decline | FR-21, FR-23 |
| Flashcards, viva, exam topics, note checker, shorten/expand | FR-29 (flashcards), FR-30–FR-32 |
| Reporting and warn/restrict/block actions | FR-33, FR-49, FR-50, FR-53 |
| Faculty features: classes, seminars, queries, research-assistance workflow, student search | FR-34, FR-36, FR-39, FR-41–FR-44 |
| Platform statistics and skill-share oversight | FR-56, FR-57 |
| Hard account removal | FR-48 (remove) |
| Reputation score and badges; moderator and alumni roles | Proposal §4A, UC diagram |
| Generated Google Meet links; session reminders | Proposal §4E, §4F |
| Personalised feed, semantic recommendations, teacher AI tools | Proposal §4B, §4G |
| Account deletion on request | NFR-19 |
| Malware scanning of uploads; screenshot-evidence protection | NFR-09 (scan), NFR-10 (reports) |
