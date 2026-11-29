# Software Requirements Specification (SRS)

**Skill Bridge: An AI-Powered Academic Collaboration and Skill-Sharing Platform**
**Course/Team code:** CSE4104-7C-T01

---

## 1. Project Title

**Skill Bridge: An AI-Powered Academic Collaboration and Skill-Sharing Platform**

Skill Bridge is a web platform for university students and teachers. It combines verified academic communities, organized sharing of class notes and videos, peer-to-peer skill exchange, and an AI learning assistant in one place.

### 1.1 Project Overview

Skill Bridge is a campus-only web platform where students, teachers, and alumni can share course notes, teach skills to each other, and get recognised for their contributions. Every member is verified through a university email and institutional ID, helping maintain a genuine and trustworthy academic community.

Currently, academic study materials are scattered across Facebook groups, Google Drive, and YouTube. Juniors and seniors rarely collaborate, and students lack a trusted platform to share and teach their skills. Skill Bridge addresses these challenges by bringing organised academic resources, peer mentoring, and AI-powered learning assistance together in one platform.

The AI assistant uses Retrieval-Augmented Generation (RAG) to answer questions using approved course materials with source citations. It can also transform study notes into quizzes, flashcards, summaries, and viva questions while helping teachers prepare learning materials and assessments.

### 1.2 Problem Statement

**01 — Scattered and unreliable academic resources**
Lecture notes, videos, and study material are spread across Facebook groups, Messenger chats, Google Drive links, and YouTube. Students waste time searching, and they cannot tell whether a resource is correct or matches their course, teacher, semester, or section.

**02 — A weak bond between students**
Juniors are often uncomfortable asking seniors for help or collaboration. In the same way, many senior students hesitate to approach teachers. Because of this, useful knowledge stays locked inside small friend circles.

**03 — No structured place to share skills**
Many students have strong academic, technical, or creative skills, but have no trusted platform to teach others. Students who want to learn a new skill struggle to find a suitable peer mentor.

**04 — Heavy workload for teachers**
Teachers find it hard to track individual student progress, prepare study material, and create assessments efficiently.

### 1.3 Objectives

The primary objectives of Skill Bridge are:

1. To develop a centralised platform for academic collaboration and knowledge sharing among university students and teachers.
2. To implement a verified registration system using institutional email, institutional ID, and academic information.
3. To provide real-identity profiles where students can show the skills they offer and the skills they want to learn.
4. To create an organised library for sharing and discovering notes, educational videos, and learning resources, sorted by course, teacher, semester, and section.
5. To encourage peer-to-peer teaching through request-based learning sessions, with Google Meet or in-person meetings.
6. To integrate an AI learning assistant that gives personalised academic support and automatically generates study material.
7. To assist teachers with resource preparation, assessments, and student progress monitoring.
8. To build a rating, review, and reputation system that rewards quality contributions.
9. To maintain content quality and user safety through admin approval, reporting, and moderation tools.

### 1.4 Scope of the Project

The system includes the following principal modules:

- Registration, login, profiles, and role-based dashboards for students, faculty, and administrators.
- Academic global feed for posts and resource sharing.
- Note and educational-resource upload, administrative approval, search, download/view tracking, stars, and reviews.
- Peer-to-peer skill requests, volunteer selection, text communication, session arrangement, and post-session feedback.
- AI learning assistance using uploaded or approved notes, including source-grounded question answering where supported by the RAG implementation.
- Faculty profiles, academic resource sharing, classes/seminars, student research-assistance posts, and academic discussion.
- Administration of users, courses, faculty/course associations, reports, resource approvals, moderation, and platform statistics.

#### Delivery Scope and Priorities

The minimum semester deliverable identified in the proposal is registration and verification; notes/video upload with admin approval; search and rating; a RAG-based assistant for question answering, summaries, and quizzes; and skill requests/session management with Google Meet scheduling. Personalised feed ranking, flashcards, viva generation, and teacher analytics are stretch or later-phase capabilities. The supplied functionality sheet additionally identifies faculty research-assistance workflows and faculty leaderboard access; these are specified below as planned faculty capabilities, subject to implementation prioritisation.

---

## 2. Functional Requirements

### 2.1 Authentication and Account Management (All Roles)

| ID | Requirement |
|---|---|
| FR-01 | Users can register an account using their name, email, student ID and password. |
| FR-02 | Faculty members can register an account using their email and password, and provide department details. |
| FR-03 | Users can log in securely using their ID/email and password. |
| FR-04 | Faculty members can log in using their email and password. |
| FR-05 | Admins can log in through the separate admin panel using the admin email and password. |
| FR-06 | The system must prevent suspended or blocked accounts from logging in and display the reason. |
| FR-07 | Users can change their password after verifying the current password. |

### 2.2 User (Student) Functions

#### Dashboard and Profile

| ID | Requirement |
|---|---|
| FR-08 | Users can access a personal dashboard showing their activity, notes, requests, stars and notifications. |
| FR-09 | Users can create and update their profile: change name, edit the "About" section, upload a profile picture and change password. |
| FR-10 | Users can list the skills they can offer on their profile. |
| FR-11 | Users can add links to their personal projects on their profile. |

#### Note Sharing

| ID | Requirement |
|---|---|
| FR-12 | Users can upload personal notes as PDF files and videos in the Note Sharing section. |
| FR-13 | Uploaded notes remain in "Pending" status and are published only after admin approval. |
| FR-14 | Users are notified when their note is approved or rejected, with the reason for rejection. |
| FR-15 | Users can view how many users and faculty members have viewed or downloaded each of their notes. |
| FR-16 | Users can download approved notes shared by others. |

#### Global Feed, Stars and Leaderboard

| ID | Requirement |
|---|---|
| FR-17 | Users can create posts in the global feed to share findings and resources. |
| FR-18 | Users can give stars to notes and global feed resources posted by other users. |
| FR-19 | Users can view their own total stars received on notes and posts. |
| FR-20 | Users can view the leaderboard showing users ranked by total stars. |

#### Peer-to-Peer Skill Exchange

| ID | Requirement |
|---|---|
| FR-21 | Users can send a skill request directly to another user to learn a specific skill. |
| FR-22 | Users can post a skill request in the global feed for anyone to respond to. |
| FR-23 | Users can accept or decline incoming skill requests. |
| FR-24 | Users can arrange an online or in-person learning session by proposing a date, time, mode and location/meeting link. |
| FR-25 | Users can communicate with other users through the platform's text chat. |
| FR-26 | After a session is completed, learners can rate and review the mentor. |

#### AI-Powered Learning Assistance

| ID | Requirement |
|---|---|
| FR-27 | Users can upload their own notes and discuss them with the AI assistant. |
| FR-28 | The AI assistant can generate a summary and an easy explanation of the notes. |
| FR-29 | The AI assistant can generate MCQ quizzes and flashcards from the notes. |
| FR-30 | The AI assistant can generate viva questions with model answers. |
| FR-31 | The AI assistant can identify important topics for exams. |
| FR-32 | The AI assistant can highlight unclear parts and possible mistakes in the notes. |

#### Reporting and Interest

| ID | Requirement |
|---|---|
| FR-33 | Users can report a post, note or user for a violation by providing a reason and a screenshot as evidence. |
| FR-34 | Users can click an "Interest" button on a faculty research assistance post (see FR-48). |

> **Note (doc set DEC-17):** the original SRS text cites "FR-48" in FR-34. The research-assistance post is defined in FR-42 and FR-43. The wording above is kept as written in the source.

### 2.3 Faculty Functions

| ID | Requirement |
|---|---|
| FR-35 | Faculty members can create and update their profile, including department, expertise and achievements. |
| FR-36 | Faculty members can offer online classes and arrange seminars for students. |
| FR-37 | Faculty members can share academic resources such as files, slides and lecture videos. |
| FR-38 | Faculty members can share personal updates such as achievements and current work in the global feed. |
| FR-39 | Faculty members can reply to students' academic queries and take part in academic discussions. |
| FR-40 | Faculty members can view the star leaderboard and receive stars on their posts and resources. |
| FR-41 | Faculty members can search for eligible students for research assistance. |
| FR-42 | Faculty members can create a global feed post requesting assistance on a specific topic of their choice. |
| FR-43 | Students can click the "Interest" button on such a post; the system then shows the student the faculty member's email address so the student can send a proposal explaining how they can help. |
| FR-44 | The faculty member receives a dashboard notification containing the interested student's email address to review the proposal. |
| FR-45 | Faculty members can see view and download statistics of the resources they share. |

### 2.4 Admin Functions

#### Access and Dashboard

| ID | Requirement |
|---|---|
| FR-46 | Admins can access the admin panel and log in using their admin email and password. |
| FR-47 | Admins can access the admin dashboard summarising pending approvals, reports, and key statistics. |

#### User and Faculty Management

| ID | Requirement |
|---|---|
| FR-48 | Admins can view and manage the database of users and faculty, including suspending and removing accounts. |
| FR-49 | Admins can view restricted accounts (students and faculty) and their restriction reasons. |
| FR-50 | Admins can issue restriction and block warnings to users who violate platform rules. |

#### Content Moderation

| ID | Requirement |
|---|---|
| FR-51 | Admins must review and approve a note before it is published in the Note Sharing section; they can also reject it with a reason. |
| FR-52 | Admins can post content in the global feed, such as PDFs, images and videos, and can request skills. |
| FR-53 | Admins can view user reports with the screenshot evidence, evaluate them, and choose to block, warn or revoke (dismiss) the report. |

#### Academic Content Management

| ID | Requirement |
|---|---|
| FR-54 | Admins can update the note section by adding new courses. |
| FR-55 | Admins can add faculty members (tutors) and their details against the corresponding courses. |

#### Monitoring and Oversight

| ID | Requirement |
|---|---|
| FR-56 | Admins can monitor platform activity and view website statistics (users, uploads, downloads, active sessions, reports). |
| FR-57 | Admins can oversee Skill Share history, ratings and reviews to maintain a safe academic environment. |

### 2.5 General System Functions

| ID | Requirement |
|---|---|
| FR-58 | The system stores all user, note, post, chat, session and review data in a database. |
| FR-59 | The system sends in-app notifications for approvals, requests, interest, session updates and warnings. |
| FR-60 | The system provides search and filtering for notes, courses, skills and users. |
| FR-61 | The system tracks views, downloads and stars for every note and resource. |

---

## 3. Non-Functional Requirements

### 3.1 Performance

| ID | Requirement |
|---|---|
| NFR-01 | Pages should load within 3 seconds under normal load. |
| NFR-02 | Standard API requests should respond within 2 seconds. |
| NFR-03 | AI-generated responses (summary, quiz, etc.) should be returned within 15 seconds for notes of typical length. |
| NFR-04 | Chat messages should be delivered to the recipient within 2 seconds. |

### 3.2 Security

| ID | Requirement |
|---|---|
| NFR-05 | Passwords must be securely hashed and never stored in plain text. |
| NFR-06 | Communication between client and server must use HTTPS. |
| NFR-07 | Role-based access control must ensure users cannot access faculty or admin functions, and faculty cannot access admin functions. |
| NFR-08 | The admin panel must be separately protected, and sessions must expire after a period of inactivity. |
| NFR-09 | Uploaded files must be validated for type (PDF/video/image) and size, and scanned or sanitised to reduce malicious uploads. |
| NFR-10 | Report screenshots and private chats must be visible only to authorised parties. |

### 3.3 Usability and Compatibility

| ID | Requirement |
|---|---|
| NFR-11 | The interface must be responsive and work on desktop, tablet and mobile browsers. |
| NFR-12 | The system should be compatible with recent versions of Chrome, Firefox, Edge and Safari. |
| NFR-13 | The interface should be simple enough for a new user to upload a note or send a skill request without training. |

### 3.4 Reliability and Availability

| ID | Requirement |
|---|---|
| NFR-14 | The system should target at least 99% availability. |
| NFR-15 | Regular automated backups of the database and uploaded files must be taken. |

### 3.5 Scalability and Maintainability

| ID | Requirement |
|---|---|
| NFR-16 | The system should support at least 1,000 concurrent users and be scalable to more. |
| NFR-17 | The code should be modular so that new features (e.g. new AI tools) can be added easily. |

### 3.6 Privacy and Data Protection

| ID | Requirement |
|---|---|
| NFR-18 | Personal data (email, ID) must not be shown to other users except where a feature requires it, such as the faculty research interest flow. |
| NFR-19 | Users can request deletion of their account and personal data. |
| NFR-20 | Notes uploaded to the AI assistant must be used only to serve the requesting user and not shown to others. |

### 3.7 Constraints and Assumptions

- The system is a web application and requires an internet connection.
- AI features depend on an external AI service/API.
- Online sessions rely on external meeting links supplied by users.
- Admins are responsible for timely review of notes and reports.

---

## 4. User Roles

### 4.1 Admin

The Admin is the platform moderator and manager.

**Responsibilities**
- Log in through the admin panel and use the dashboard.
- Manage users and faculty (suspend, remove, restrict, warn, block).
- Approve or reject notes before publication.
- Handle user reports using screenshot evidence.
- Add courses, faculty members (tutors) and faculty details.
- Post content in the global feed.
- Monitor platform activity, statistics, and Skill Share history and reviews.

### 4.2 User (Student)

The User is the primary learner and contributor.

**Responsibilities**
- Register, log in and maintain a profile with skills and project links.
- Upload notes and share resources in the global feed.
- Give stars to notes and posts, and compete on the leaderboard.
- Request, offer and take part in skill-exchange sessions; chat and review mentors.
- Use the AI assistant for study support.
- Show interest in faculty research posts and report violations.

### 4.3 Faculty

Faculty members are academic mentors and guides.

**Responsibilities**
- Register, log in and maintain a profile with department, expertise and achievements.
- Offer online classes and arrange seminars.
- Share academic resources and personal achievements.
- Answer student queries and join academic discussions.
- Post research assistance requests and review student interest.
- Use the star leaderboard.

---

## 5. Use Cases

The use cases below describe representative interactions. Preconditions and postconditions are included to support implementation and testing.

> **Standard precondition (all use cases except UC-01 and UC-02):** Actor has an active account and the required role/permissions, unless this use case is registration. In the source this sentence is repeated in every use case table; it is stated once here for readability, and the Precondition rows below keep it verbatim.

### UC-01: Student Registration and Verification

| Attribute | Description |
|---|---|
| Primary actor | Student |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Student opens registration and enters email, password, and institutional ID.<br>2. Student submits the form and enters the email one-time code.<br>3. Student provides required academic details for identity verification. |
| System response | System validates the submitted data, sends/verifies the code, creates the account, and marks institutional verification as pending until the required administrative check is complete. |
| Postcondition | Account is created; verification status is recorded. |

### UC-02: Faculty Registration and Profile Setup

| Attribute | Description |
|---|---|
| Primary actor | Faculty |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Faculty member registers with an appropriate email and password.<br>2. Faculty member enters department, expertise, and achievements.<br>3. Faculty member completes any required verification. |
| System response | System creates the faculty account, stores profile details, and provides faculty dashboard access according to verification status. |
| Postcondition | Faculty profile is available with the correct account status. |

### UC-03: Secure Login

| Attribute | Description |
|---|---|
| Primary actor | Student / Faculty / Admin |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Actor opens the relevant login page.<br>2. Actor enters the configured identifier/email and password.<br>3. Actor submits the credentials. |
| System response | System validates credentials and account status. If valid, it creates an authenticated session and opens the actor's role-specific dashboard; otherwise, it displays an error. |
| Postcondition | Authenticated actor reaches the appropriate dashboard, or access is denied. |

### UC-04: Update Profile

| Attribute | Description |
|---|---|
| Primary actor | Student / Faculty |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Actor opens profile settings.<br>2. Actor edits permitted fields and optionally uploads a profile picture or adds project links.<br>3. Actor saves changes. |
| System response | System validates and stores the updated profile and displays the latest information. |
| Postcondition | Profile changes are saved and visible according to privacy rules. |

### UC-05: Submit Note for Approval

| Attribute | Description |
|---|---|
| Primary actor | Student / Faculty |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Actor opens Note Sharing.<br>2. Actor selects a file and enters resource/course metadata.<br>3. Actor submits the resource. |
| System response | System stores the submission with Pending status and places it in the administrator review queue. It is not publicly listed before approval. |
| Postcondition | A pending submission is recorded for review. |

### UC-06: Approve and Publish Note

| Attribute | Description |
|---|---|
| Primary actor | Admin |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Admin signs in and opens pending note submissions.<br>2. Admin reviews the note and its metadata.<br>3. Admin approves or rejects the submission. |
| System response | System records the decision. An approved note becomes available to authorised users; a rejected note remains unpublished and its status is updated. |
| Postcondition | The resource has an auditable approval outcome. |

### UC-07: Browse, Download, and Rate Resource

| Attribute | Description |
|---|---|
| Primary actor | Student / Faculty |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Actor searches or browses approved resources.<br>2. Actor opens a resource and optionally downloads it.<br>3. Actor gives a star rating and/or writes a review. |
| System response | System displays matching approved resources, records view/download events where supported, and stores the rating/review against the resource. |
| Postcondition | Resource interaction and feedback are recorded. |

### UC-08: Create Skill-Learning Request

| Attribute | Description |
|---|---|
| Primary actor | Student / Learner |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Learner describes the skill/topic they want to learn.<br>2. Learner chooses a direct request or global-feed publication.<br>3. Learner submits the request. |
| System response | System creates the request and makes it visible to the selected recipient or eligible community users. |
| Postcondition | An open skill request is available for responses. |

### UC-09: Volunteer and Select Mentor

| Attribute | Description |
|---|---|
| Primary actor | Student / Volunteer / Learner |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. A user views an open request and volunteers.<br>2. The learner views volunteer profiles.<br>3. The learner selects a mentor. |
| System response | System records each volunteer and notifies the learner. It records the learner's selected mentor and updates the request/session workflow. |
| Postcondition | A mentor is selected for the learning request. |

### UC-10: Arrange and Complete Learning Session

| Attribute | Description |
|---|---|
| Primary actor | Learner / Mentor |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Participants communicate using platform text chat.<br>2. They agree on online or in-person format and a time.<br>3. For an online session, they use the generated/facilitated meeting link.<br>4. After the session, the learner submits a rating/review. |
| System response | System stores session details, provides the online meeting link when integration is available, and records post-session feedback. |
| Postcondition | Session history and mentor feedback are stored. |

### UC-11: Ask AI About a Note

| Attribute | Description |
|---|---|
| Primary actor | Student / Faculty |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Actor selects an approved note or privately uploads a note.<br>2. Actor enters a question or requests an explanation/summary.<br>3. Actor submits the prompt. |
| System response | System retrieves relevant note content where RAG is configured, sends the relevant context to the AI service, and returns a response with source references where available. |
| Postcondition | AI response is displayed in the user's private interaction. |

### UC-12: Generate Quiz from Notes

| Attribute | Description |
|---|---|
| Primary actor | Student / Faculty |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Actor selects a note and chooses quiz generation.<br>2. Actor submits the request and any available options. |
| System response | System processes the note content and generates MCQs with answers and explanations. |
| Postcondition | Generated quiz is displayed for study use. |

### UC-13: Report a Violation

| Attribute | Description |
|---|---|
| Primary actor | Student / Faculty |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Actor opens report action for a user or content item.<br>2. Actor describes the violation and attaches a screenshot/evidence where applicable.<br>3. Actor submits the report. |
| System response | System records the report and evidence and places it in the administrator review queue. |
| Postcondition | Report is available for administrative evaluation. |

### UC-14: Review Report and Take Action

| Attribute | Description |
|---|---|
| Primary actor | Admin |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Admin opens a report and reviews its description/evidence.<br>2. Admin evaluates the reported activity.<br>3. Admin warns/restricts/blocks the relevant account or dismisses/revokes the report. |
| System response | System applies the selected action, updates account/report status, and records the administrative decision. |
| Postcondition | Report is resolved with a recorded outcome. |

### UC-15: Publish Research Assistance Request

| Attribute | Description |
|---|---|
| Primary actor | Faculty |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Faculty member creates a post describing the research topic and assistance required.<br>2. Faculty publishes the post.<br>3. Student selects the interest action. |
| System response | System publishes the request and records interested students. It provides the faculty contact email to the student and sends a dashboard notification to faculty with the student's email, subject to consent/privacy settings. |
| Postcondition | Faculty can receive and review student proposals outside or through the agreed contact workflow. |

### UC-16: Manage Course and Faculty Records

| Attribute | Description |
|---|---|
| Primary actor | Admin |
| Precondition | Actor has an active account and the required role/permissions, unless this use case is registration. |
| Main flow | 1. Admin opens course management.<br>2. Admin adds or edits a course and associates faculty/tutor details.<br>3. Admin saves the record. |
| System response | System validates and stores course and faculty associations for use in resource categorisation and discovery. |
| Postcondition | Updated course information is available to relevant modules. |

---

## 6. Data Entities

| Entity | Representative information |
|---|---|
| User account | Institutional/email identifier, password hash, role, verification status, account status. |
| Profile | Name, photo, About/Bio, department/academic information, skills offered/wanted, project links. |
| Faculty profile | Department, expertise, achievements, faculty contact information. |
| Course | Course code/name, department, associated faculty/tutor, semester/section metadata where applicable. |
| Resource / Note | Uploader, title, file or media reference, course metadata, submission status, approval decision, view/download counts. |
| Feed post | Author, post text, attachments, post type, creation time, visibility. |
| Rating / Review | Reviewer, target resource/mentor, star value, written review, associated session where applicable. |
| Skill request | Learner, topic/description, visibility, volunteers, selected mentor, status. |
| Session / Message | Participants, session format/time/link, session status, chat messages, completion and feedback. |
| AI interaction | User, selected/private source material, prompt, generated response, source references where available. |
| Report | Reporter, reported account/content, description, screenshot/evidence, review status, admin action. |

### Constraints

- Only authenticated users may access protected platform features.
- Administrative functions shall be available only to authorized administrators.
- Only approved notes/resources may appear in the public Note Sharing library.
- A resource's approval state shall be maintained as a distinct status (for example: Pending, Approved, Rejected).
- Users may rate or review only eligible resources or completed skill sessions; duplicate-rating policy must be defined by the team before implementation.
- Skill requests may receive multiple volunteers, but the learner selects the mentor for the planned session.
- Mentor reputation updates shall be based on valid feedback associated with a completed session.
- Private AI-uploaded notes shall remain private unless separately submitted to the public resource library.
- AI-generated exam-topic suggestions are advisory and must not be represented as guaranteed examination content.
