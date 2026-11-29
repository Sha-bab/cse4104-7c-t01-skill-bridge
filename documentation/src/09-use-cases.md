# 05 — Use Cases

> `UC-01`–`UC-16` come from the SRS §5. `UC-17`+ are **derived** from the Use Case Diagram / Proposal (no SRS narrative) — confirm before building.
> The SRS repeats one generic precondition for every case ("Actor has an active account and the required role/permissions, unless this is registration"). It is stated once here and **applies to all UCs except UC-01/UC-02**. Additional authentication/verification limits: DEC-22.

## 1. SRS use cases

### UC-01: Student Registration and Verification
- **Actor:** Student · **Priority:** MVP · **FRs:** FR-01, FR-G01, FR-G02
- **Main flow:** (1) Student enters email, password, institutional ID. (2) Submits the form and enters the emailed one-time code. (3) Provides required academic details for identity verification.
- **System response:** Validates data, sends/verifies code, creates the account, marks institutional verification **pending** until the admin check completes.
- **Postcondition:** Account created; verification status recorded.
- **Rules:** BR-A02, A04, A05.

### UC-02: Faculty Registration and Profile Setup
- **Actor:** Faculty · **Priority:** MVP · **FRs:** FR-02, FR-35
- **Main flow:** (1) Registers with email and password. (2) Enters department, expertise, achievements. (3) Completes any required verification (DEC-07).
- **System response:** Creates faculty account, stores profile, gives faculty dashboard access according to verification status.
- **Postcondition:** Faculty profile available with correct account status.

### UC-03: Secure Login
- **Actor:** Student / Faculty / Admin · **Priority:** MVP · **FRs:** FR-03–06, FR-46
- **Main flow:** (1) Opens the relevant login page. (2) Enters identifier/email and password. (3) Submits.
- **System response:** Validates credentials **and account status**. Valid → authenticated session and role-specific dashboard; otherwise error (blocked/suspended shows reason).
- **Postcondition:** Actor reaches the correct dashboard, or access is denied.

### UC-04: Update Profile
- **Actor:** Student / Faculty · **Priority:** MVP · **FRs:** FR-09–11, FR-35
- **Main flow:** (1) Opens profile settings. (2) Edits permitted fields; optionally uploads picture, adds project links. (3) Saves.
- **System response:** Validates, stores, shows latest info.
- **Postcondition:** Changes saved and visible per privacy rules (NFR-18).

### UC-05: Submit Note for Approval
- **Actor:** Student / Faculty · **Priority:** MVP · **FRs:** FR-12, FR-13, FR-37
- **Main flow:** (1) Opens Note Sharing. (2) Selects file, enters resource/course metadata. (3) Submits.
- **System response:** Stores with **Pending** status and places in admin review queue. Not publicly listed before approval.
- **Postcondition:** Pending submission recorded.

### UC-06: Approve and Publish Note
- **Actor:** Admin (and Moderator, DEC-04) · **Priority:** MVP · **FRs:** FR-51, FR-14
- **Main flow:** (1) Signs in and opens pending submissions. (2) Reviews note + metadata. (3) Approves or rejects.
- **System response:** Records the decision. Approved → available to authorised users (and indexed for RAG, FR-G14). Rejected → stays unpublished, status updated, uploader notified with reason.
- **Postcondition:** Resource has an auditable approval outcome.

### UC-07: Browse, Download, and Rate Resource
- **Actor:** Student / Faculty · **Priority:** MVP · **FRs:** FR-16, FR-60, FR-61, FR-G16
- **Main flow:** (1) Searches/browses approved resources. (2) Opens a resource, optionally downloads. (3) Gives star rating and/or review.
- **System response:** Shows matching approved resources, records view/download events, stores rating/review.
- **Postcondition:** Interaction and feedback recorded. (Duplicate policy: DEC-01.)

### UC-08: Create Skill-Learning Request
- **Actor:** Student / Learner · **Priority:** MVP · **FRs:** FR-21, FR-22
- **Main flow:** (1) Describes skill/topic to learn. (2) Chooses direct request or global-feed publication. (3) Submits.
- **System response:** Creates request; visible to the selected recipient or eligible community users.
- **Postcondition:** Open skill request available for responses.

### UC-09: Volunteer and Select Mentor
- **Actor:** Student / Volunteer / Learner · **Priority:** MVP · **FRs:** FR-23, FR-G09, FR-G10
- **Main flow:** (1) A user views an open request and volunteers. (2) Learner views volunteer profiles. (3) Learner selects a mentor.
- **System response:** Records each volunteer and notifies the learner; records the selected mentor; updates request/session workflow.
- **Postcondition:** Mentor selected.

### UC-10: Arrange and Complete Learning Session
- **Actor:** Learner / Mentor · **Priority:** MVP · **FRs:** FR-24, FR-25, FR-26, FR-G11
- **Main flow:** (1) Participants chat. (2) Agree on online/in-person and time. (3) Online: use generated/facilitated meeting link. (4) After the session, learner submits rating/review.
- **System response:** Stores session details, provides the online meeting link when integration is available, records feedback.
- **Postcondition:** Session history and mentor feedback stored.

### UC-11: Ask AI About a Note
- **Actor:** Student / Faculty · **Priority:** MVP · **FRs:** FR-27, FR-28, FR-G13, FR-G14
- **Main flow:** (1) Selects an approved note or privately uploads one. (2) Enters a question or requests an explanation/summary. (3) Submits.
- **System response:** Retrieves relevant note content (RAG), sends context to the AI service, returns a response **with source references**.
- **Postcondition:** AI response shown in the user's **private** interaction.

### UC-12: Generate Quiz from Notes
- **Actor:** Student / Faculty · **Priority:** MVP · **FRs:** FR-29
- **Main flow:** (1) Selects a note, chooses quiz generation. (2) Submits with any available options.
- **System response:** Processes note content, generates MCQs with answers and explanations.
- **Postcondition:** Quiz displayed for study.

### UC-13: Report a Violation
- **Actor:** Student / Faculty · **Priority:** PLANNED · **FRs:** FR-33
- **Main flow:** (1) Opens report action for a user/content item. (2) Describes violation, attaches screenshot where applicable. (3) Submits.
- **System response:** Records report + evidence; places in admin queue.
- **Postcondition:** Report available for evaluation.

### UC-14: Review Report and Take Action
- **Actor:** Admin · **Priority:** PLANNED · **FRs:** FR-53, FR-50
- **Main flow:** (1) Opens report, reviews description/evidence. (2) Evaluates. (3) Warns / restricts / blocks the account, or dismisses/revokes the report.
- **System response:** Applies action, updates account and report status, records decision.
- **Postcondition:** Report resolved with a recorded outcome.

### UC-15: Publish Research Assistance Request
- **Actor:** Faculty · **Priority:** PLANNED · **FRs:** FR-42, FR-43, FR-44, FR-34
- **Main flow:** (1) Faculty creates post describing the topic and assistance needed. (2) Publishes. (3) Student selects "Interest".
- **System response:** Publishes; records interested students; gives the student the faculty email; sends faculty a dashboard notification with the student's email, **subject to consent/privacy settings** (DEC-24).
- **Postcondition:** Faculty can receive and review proposals outside or through the agreed contact workflow.

### UC-16: Manage Course and Faculty Records
- **Actor:** Admin · **Priority:** MVP · **FRs:** FR-54, FR-55
- **Main flow:** (1) Opens course management. (2) Adds/edits a course and associates faculty/tutor details. (3) Saves.
- **System response:** Validates and stores course and faculty associations for categorisation and discovery.
- **Postcondition:** Updated course info available to relevant modules.

## 2. Derived use cases (from Use Case Diagram / Proposal)

| ID | Use case | Actor | FRs | Priority | Notes |
|---|---|---|---|---|---|
| UC-17 | Verify institutional ID | Admin | FR-G01 | MVP | Approve/reject pending accounts |
| UC-18 | Generate summary / short notes (shorten/expand) | Student/Faculty | FR-28, FR-G15 | MVP (summary) | AI core |
| UC-19 | Generate flashcards | Student/Faculty | FR-29 | STRETCH | |
| UC-20 | Generate viva questions + model answers | Student/Faculty | FR-30 | STRETCH | |
| UC-21 | Suggest important exam topics | Student/Faculty | FR-31 | PLANNED | Advisory only (BR-AI04) |
| UC-22 | Check notes for gaps and errors | Student/Faculty | FR-32 | PLANNED | |
| UC-23 | Post in global feed | User | FR-17, 38, 52 | PLANNED | |
| UC-24 | Comment and discuss | User | FR-G03 | PLANNED | |
| UC-25 | Give star / View leaderboard | User | FR-18–20 | PLANNED | DEC-02, DEC-12 |
| UC-26 | Chat with user | User | FR-25 | MVP | |
| UC-27 | View notifications | User | FR-59 | MVP | |
| UC-28 | View my resource statistics | User | FR-15, 45 | PLANNED | |
| UC-29 | Offer class / seminar | Faculty | FR-36 | PLANNED | |
| UC-30 | Search eligible students; review interested students | Faculty | FR-41, 44 | PLANNED | |
| UC-31 | Answer student queries | Faculty | FR-39 | PLANNED | |
| UC-32 | Monitor platform and statistics; oversee skill-share history/reviews | Admin | FR-56, 57 | PLANNED | |
| UC-33 | Manage users, faculty and moderators | Admin | FR-48–50 | MVP (users) | |
| UC-34 | Extract text and index material (RAG) | System (AI core) | FR-G14 | MVP | «include» by every AI use case |
| UC-35 | Generate AI response (RAG + LLM) | System (AI core) | FR-27–32 | MVP | «include» by every AI use case |
| UC-36 | Teacher AI tools: provide lectures to AI, give prompt/preferences, generate slides, generate exam questions (CT/Mid/Final), review/edit/export AI output, view student progress | Faculty | FR-G20 | LATER | DEC-18 |

**Diagram relationships to preserve:** Register «include» Verify email (OTP); Generate Google Meet link «extend» Arrange learning session; Rate mentor «extend» Arrange learning session; Warn/restrict/block «extend» Handle reports; every AI use case «include»s the shared AI core (UC-34/35), which calls the external AI service. External systems: Google Calendar & Meet API, Email Service (verification codes), AI Service (LLM + embeddings).

## 3. Test mapping
Each `UC` becomes at least one end-to-end test (happy path) plus one failure path (e.g. blocked account login, non-owner access, unapproved resource visibility). See `plan.md` §4.
