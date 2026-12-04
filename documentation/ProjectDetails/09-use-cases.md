# 09 — Use Cases (MVP)

> UC IDs follow the SRS (UC-01–16) and the Use Case Diagram (UC-17+). Only MVP use cases are listed; the rest are CUT.
> **Common precondition** (all UCs except UC-01/02): actor has an active, **verified** account with the required role (DEC-22).

## 1. Use cases

### UC-01 Student Registration and Verification
- **Actor:** Student · **FRs:** FR-01, G01, G02 · **Rules:** BR-A02, A04, A05
- **Flow:** (1) Enters name, university email, institutional ID, password, department, semester. (2) Submits and enters emailed OTP. (3) Sees "ID check pending".
- **System:** Validates, sends/verifies OTP, creates account with `email_verified`, creates a pending `institutional_id` verification.
- **Post:** Account exists; awaiting admin.
- **Failures:** wrong/expired OTP, attempt limit, disallowed email domain, duplicate email/ID.

### UC-02 Faculty Registration
- **Actor:** Faculty · **FRs:** FR-02, FR-35 · **Rules:** BR-A03–A05
- **Flow:** Same as UC-01 with department, expertise, achievements.
- **Post:** Faculty account pending admin approval (DEC-07).

### UC-03 Secure Login
- **Actor:** Student / Faculty / Admin · **FRs:** FR-03–06, 46
- **Flow:** Opens the relevant login page → identifier + password → submit.
- **System:** Validates credentials and account status. Success → role dashboard. Blocked/suspended → denied with reason.
- **Failures:** bad credentials (generic error), blocked/suspended, wrong login page for role.

### UC-04 Update Profile
- **Actor:** Student / Faculty · **FRs:** FR-09, 10, G12, 35
- **Flow:** Opens profile → edits name, bio, photo, semester/section, skills → saves.
- **Post:** Saved; public view excludes email/ID.

### UC-05 Submit Note for Approval
- **Actor:** Student / Faculty · **FRs:** FR-12, 13, 37 · **Rules:** BR-R01, R08, R09
- **Flow:** Opens upload → selects PDF, enters title, course, optional teacher/section → submits.
- **System:** Validates type/size/magic bytes; stores as `pending`; adds to admin queue.
- **Failures:** non-PDF, too large.

### UC-06 Approve or Reject Note
- **Actor:** Admin · **FRs:** FR-51, 14 · **Rules:** BR-R02–R04
- **Flow:** Opens pending queue → previews file → approves or rejects with reason.
- **System:** Records decision; approved → indexes for RAG; notifies uploader.

### UC-07 Browse, Download and Review a Note
- **Actor:** Student / Faculty · **FRs:** FR-16, 60, G16 · **Rules:** BR-R05, R10
- **Flow:** Searches/filters → opens a note → downloads → rates and reviews.
- **System:** Lists approved notes only; stores/updates the user's single review.

### UC-08 Create Skill Request
- **Actor:** Student · **FRs:** FR-22 · **Rules:** BR-S01
- **Flow:** Picks/creates a skill, describes what to learn → submits.
- **Post:** `open` request on the Open requests page.

### UC-09 Volunteer and Select Mentor
- **Actor:** Student (volunteer, learner) · **FRs:** G09, G10 · **Rules:** BR-S03, S04
- **Flow:** (1) Volunteers on an open request. (2) Learner views volunteer profiles. (3) Learner selects one.
- **System:** Notifies learner of each volunteer; on selection notifies the mentor, marks others `declined`, opens a conversation.

### UC-10 Arrange and Complete Session
- **Actor:** Learner / Mentor · **FRs:** FR-24, 25, 26 · **Rules:** BR-S05–S09
- **Flow:** (1) Chat to agree. (2) Either participant schedules mode, time, pasted link or location (`scheduled`). (3) Either marks complete. (4) Learner reviews mentor.
- **System:** Stores session, notifies the other party on each change; shows safe-meeting tip for in-person.

### UC-11 Ask AI About a Note
- **Actor:** Student / Faculty · **FRs:** FR-27, G13, G14 · **Rules:** BR-AI01–AI03
- **Flow:** (1) Selects an approved note or uploads a private PDF. (2) Asks a question. (3) Submits.
- **System:** Retrieves scoped chunks → LLM → answer with citations, or "not found".
- **Post:** Saved in the user's private history.

### UC-12 Generate Summary and Quiz
- **Actor:** Student / Faculty · **FRs:** FR-28, 29
- **Flow:** Selects a note → chooses Summary or Quiz (+ question count) → submits.
- **System:** Generates schema-valid output (`10` §5); stores it.

### UC-16 Manage Courses and Teachers
- **Actor:** Admin · **FRs:** FR-54, 55
- **Flow:** Opens course management → adds/edits course → adds teacher names (optionally linked to a faculty account) → saves.

### UC-17 Verify Institutional ID
- **Actor:** Admin · **FRs:** G01
- **Flow:** Opens verification queue → reviews submitted details → approves or rejects with reason.
- **System:** Sets `verified` / `rejected`; notifies the user.

### UC-26 Chat
- **Actor:** Learner / Mentor · **FRs:** FR-25 · **Rules:** BR-S08
- **Flow:** Opens conversation → sends/receives messages in real time.

### UC-27 View Notifications
- **Actor:** Any user · **FRs:** FR-59
- **Flow:** Opens bell → sees list → marks read.

### UC-33 Manage Users
- **Actor:** Admin · **FRs:** FR-48
- **Flow:** Searches/filters users → suspends, blocks or reinstates with a reason.
- **System:** Updates `account_status` + `restriction_reason`; notifies the user.

### UC-34 / UC-35 AI core (system)
- **UC-34** Extract text and index material (RAG). **UC-35** Generate AI response (RAG + LLM). Every AI use case «include»s both. External system: AI Service (LLM + embeddings).

## 2. Diagram relationships to preserve
Register «include» Verify email (OTP) · every AI use case «include» UC-34/35. External systems in MVP: Email Service, AI Service. (Google Calendar & Meet API is CUT.)

## 3. CUT use cases
UC-13, 14 (reports), 15 (research request), 19–22 (flashcards, viva, exam topics, note checker), 23–25 (feed, comments, stars/leaderboard), 28 (resource stats), 29–31 (faculty extras), 32 (platform stats), 36 (teacher AI tools).

## 4. Test mapping
Each MVP UC → one E2E happy path + one failure path (blocked login, non-owner access, pending note invisible, cross-user private AI access denied).
