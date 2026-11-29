# 02 — Functional Requirements

> `FR-01`–`FR-61` are **verbatim in meaning** from the SRS. Priority tags: `MVP` / `PLANNED` / `STRETCH` / `LATER` (see `00` §5). Tags are derived from the SRS delivery scope — adjust if your priorities differ.
> Section 7 lists **derived gap requirements (`FR-Gxx`)**: things the Proposal, ER, or Use Case Diagram require but the SRS FR list does not number. **Confirm before building.**

## 1. Authentication and Account Management (All Roles)

| ID | Requirement | Role | Priority |
|---|---|---|---|
| FR-01 | Users can register using name, email, student ID and password. | Student | MVP |
| FR-02 | Faculty can register using email and password, and provide department details. | Faculty | MVP |
| FR-03 | Users can log in securely using ID/email and password. | Student | MVP |
| FR-04 | Faculty can log in using email and password. | Faculty | MVP |
| FR-05 | Admins log in through the separate admin panel using admin email and password. | Admin | MVP |
| FR-06 | System prevents suspended/blocked accounts from logging in and displays the reason. | All | MVP |
| FR-07 | Users can change password after verifying the current password. | All | MVP |

## 2. User (Student) Functions

### Dashboard and Profile
| ID | Requirement | Priority |
|---|---|---|
| FR-08 | Personal dashboard showing activity, notes, requests, stars and notifications. | MVP |
| FR-09 | Create/update profile: change name, edit "About", upload profile picture, change password. | MVP |
| FR-10 | List skills they can offer on their profile. (Proposal also: skills **wanted** → FR-G12) | MVP |
| FR-11 | Add links to personal projects on profile. | MVP |

### Note Sharing
| ID | Requirement | Priority |
|---|---|---|
| FR-12 | Upload personal notes as PDF files and videos in Note Sharing. (formats: DEC-05) | MVP |
| FR-13 | Uploaded notes stay `Pending`; published only after admin approval. | MVP |
| FR-14 | Users are notified when a note is approved or rejected, with the rejection reason. | MVP |
| FR-15 | Users can view how many users and faculty viewed/downloaded each of their notes. | PLANNED |
| FR-16 | Users can download approved notes shared by others. | MVP |

### Global Feed, Stars and Leaderboard
| ID | Requirement | Priority |
|---|---|---|
| FR-17 | Create posts in the global feed to share findings and resources. | PLANNED (minimal feed needed for FR-22; DEC-19) |
| FR-18 | Give stars to notes and feed resources posted by other users. | PLANNED |
| FR-19 | View own total stars received on notes and posts. | PLANNED |
| FR-20 | View leaderboard ranked by total stars. | PLANNED |

### Peer-to-Peer Skill Exchange
| ID | Requirement | Priority |
|---|---|---|
| FR-21 | Send a skill request directly to another user to learn a specific skill. | MVP |
| FR-22 | Post a skill request in the global feed for anyone to respond to. | MVP |
| FR-23 | Accept or decline incoming skill requests. | MVP |
| FR-24 | Arrange online/in-person session by proposing date, time, mode, location/meeting link. | MVP |
| FR-25 | Communicate with other users via platform text chat. | MVP |
| FR-26 | After a session is completed, learners can rate and review the mentor. | MVP |

### AI-Powered Learning Assistance
| ID | Requirement | Priority |
|---|---|---|
| FR-27 | Upload own notes and discuss them with the AI assistant. | MVP |
| FR-28 | AI generates a summary and an easy explanation of the notes. | MVP |
| FR-29 | AI generates MCQ quizzes **and** flashcards from notes. | Quiz: MVP · Flashcards: STRETCH |
| FR-30 | AI generates viva questions with model answers. | STRETCH |
| FR-31 | AI identifies important topics for exams (advisory — BR-AI04). | PLANNED |
| FR-32 | AI highlights unclear parts and possible mistakes in notes. | PLANNED |

### Reporting and Interest
| ID | Requirement | Priority |
|---|---|---|
| FR-33 | Report a post, note or user with a reason and a screenshot as evidence. | PLANNED |
| FR-34 | Click "Interest" on a faculty research-assistance post (**see FR-42/FR-43**; SRS text cites FR-48 in error — DEC-17). | PLANNED |

## 3. Faculty Functions

| ID | Requirement | Priority |
|---|---|---|
| FR-35 | Create/update profile: department, expertise, achievements. | MVP |
| FR-36 | Offer online classes and arrange seminars. | PLANNED |
| FR-37 | Share academic resources: files, slides, lecture videos. | MVP |
| FR-38 | Share personal updates (achievements, current work) in the global feed. | PLANNED |
| FR-39 | Reply to students' academic queries and join academic discussions. | PLANNED |
| FR-40 | View the star leaderboard and receive stars on posts/resources. | PLANNED |
| FR-41 | Search for eligible students for research assistance. | PLANNED |
| FR-42 | Create a global-feed post requesting assistance on a specific topic. | PLANNED |
| FR-43 | Students click "Interest"; system shows the student the faculty email so they can send a proposal. | PLANNED |
| FR-44 | Faculty receives a dashboard notification with the interested student's email. | PLANNED |
| FR-45 | Faculty can see view/download statistics of resources they share. | PLANNED |

## 4. Admin Functions

### Access and Dashboard
| ID | Requirement | Priority |
|---|---|---|
| FR-46 | Access admin panel and log in with admin email/password. | MVP |
| FR-47 | Admin dashboard summarising pending approvals, reports, key statistics. | MVP |

### User and Faculty Management
| ID | Requirement | Priority |
|---|---|---|
| FR-48 | View/manage database of users and faculty, including suspending and removing accounts. | MVP |
| FR-49 | View restricted accounts (students and faculty) and restriction reasons. | PLANNED |
| FR-50 | Issue restriction and block warnings to users who violate rules. | PLANNED |

### Content Moderation
| ID | Requirement | Priority |
|---|---|---|
| FR-51 | Review and approve a note before publication; may reject with a reason. | MVP |
| FR-52 | Post content in the global feed (PDFs, images, videos) and request skills. | PLANNED |
| FR-53 | View reports with screenshot evidence, evaluate, and block, warn, or revoke (dismiss). | PLANNED |

### Academic Content Management
| ID | Requirement | Priority |
|---|---|---|
| FR-54 | Update the note section by adding new courses. | MVP |
| FR-55 | Add faculty (tutors) and details against the corresponding courses. | MVP |

### Monitoring and Oversight
| ID | Requirement | Priority |
|---|---|---|
| FR-56 | Monitor platform activity and statistics (users, uploads, downloads, active sessions, reports). | PLANNED |
| FR-57 | Oversee Skill Share history, ratings and reviews. | PLANNED |

## 5. General System Functions

| ID | Requirement | Priority |
|---|---|---|
| FR-58 | Store all user, note, post, chat, session and review data in a database. | MVP |
| FR-59 | In-app notifications for approvals, requests, interest, session updates, warnings. | MVP |
| FR-60 | Search and filtering for notes, courses, skills and users. | MVP |
| FR-61 | Track views, downloads and stars for every note/resource. | MVP |

## 6. Traceability: FR → module

| Module (backend folder) | FRs |
|---|---|
| `auth` | FR-01–07, 46, G01, G02 |
| `users` (profile, skills, projects) | FR-08–11, 35, G12 |
| `courses` | FR-54, 55 |
| `resources` | FR-12–16, 37, 45, 51, 60, 61 |
| `feed` | FR-17–20, 38, 40, 42, 52, G03 |
| `skill-requests` / `sessions` | FR-21–26, G09–G11 |
| `chat` | FR-25 |
| `notifications` | FR-14, 44, 59, G08 |
| `ai` | FR-27–32, G13–G15 |
| `reports` / `admin` | FR-33, 47–50, 53, 56, 57 |
| `faculty` | FR-36, 39, 41–44 |

## 7. Derived gap requirements (confirm before building)

These are required by Proposal / UC / ER but have no `FR-xx` in the SRS.

| ID | Requirement | Source | Priority |
|---|---|---|---|
| FR-G01 | Admin reviews and approves/rejects **institutional ID verification** of new accounts (appears in "pending approvals", FR-47). | Proposal 4A, UC-01 | MVP |
| FR-G02 | Email **OTP** verification at registration (send, expire, resend, attempt limits). | Proposal 4A, UC-01, ER `verification` | MVP |
| FR-G03 | **Comment & discuss** on feed posts/resources. (No ER entity yet — `[ADD] comment`.) | UC diagram, FR-39 | PLANNED |
| FR-G04 | **Reputation score and badges** on profile; mentor reputation updates from session reviews. (DEC-11) | Proposal 4A, objective 8, BR-S10 | PLANNED |
| FR-G05 | **Block user** and **report** tools for users. | Proposal 4F | PLANNED |
| FR-G06 | Admin approval also applies to **videos** (not only PDFs). | Proposal 4C | MVP |
| FR-G07 | **Collaboration posts** (share learning outside syllabus/project and invite others). | Proposal 4B | PLANNED |
| FR-G08 | **Session reminder** notifications. (DEC-20) | Proposal 4F | PLANNED |
| FR-G09 | **Volunteer** for a public request; learner sees all volunteers. | Proposal 4E, UC-09, ER `volunteer` | MVP |
| FR-G10 | Learner **selects a mentor** from volunteers. | UC-09 | MVP |
| FR-G11 | **Generate Google Meet link** for online sessions (DEC-06). | Proposal 4E, UC diagram | MVP |
| FR-G12 | Profile lists skills **wanted** as well as offered (`user_skill.skill_type`). | Proposal 4A, ER | MVP |
| FR-G13 | **Q&A over approved course notes** with citations (not only private notes). | Proposal 4D, UC-11, UC diagram | MVP |
| FR-G14 | **Text extraction + embedding indexing** of approved and private notes for RAG. | UC diagram, Proposal §5 | MVP |
| FR-G15 | AI note **shorten/expand** and private-note upload from the AI screen. | Proposal 4D | PLANNED |
| FR-G16 | Search/filter notes by **course code, teacher, department, semester, section**. | Proposal 4C | MVP |
| FR-G17 | **Personalised feed** (recommended by department/semester/courses), highly rated discovery. | Proposal 4B | STRETCH |
| FR-G18 | **Semantic search and recommendations** for notes and mentors. | Proposal §2 | STRETCH |
| FR-G19 | **Moderator** role actions (approve/reject notes, handle reports). (DEC-04) | UC diagram | PLANNED |
| FR-G20 | **Teacher AI tools**: provide lectures to AI, generate slides, generate exam questions (CT/Mid/Final), review/edit/export AI output, view student progress, analytics. (DEC-18) | UC diagram, Proposal 4G | LATER |
