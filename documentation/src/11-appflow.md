# App Flow

> User journeys, navigation, and state diagrams. Derived from SRS use cases and the Use Case Diagram. Rule IDs refer to `01`; use-case IDs to `05`.

## 1. Entry points and navigation map

| Role | Entry | Home after login | Primary navigation |
|---|---|---|---|
| Anonymous | `/` landing, `/register`, `/login` | — | Register (student/faculty), Login |
| Student | `/login` | Dashboard | Dashboard · Notes · AI Assistant · Skill Exchange · Chat · Feed* · Leaderboard* · Notifications · Profile |
| Faculty | `/login` | Faculty dashboard | Dashboard · My Resources · Notes · AI Assistant · Classes/Seminars* · Research Posts* · Feed* · Notifications · Profile |
| Admin / Moderator | `/admin/login` (separate) | Admin dashboard | Dashboard · Verifications · Note Approvals · Reports · Users · Courses & Tutors · Statistics* · Skill-share Oversight* |

`*` = `PLANNED`/`STRETCH` (not in MVP).

```mermaid
flowchart TD
  L["Landing"] --> R["Register"]
  L --> LG["Login"]
  L --> AL["Admin login (separate)"]
  LG --> D["Student / Faculty dashboard"]
  AL --> AD["Admin dashboard"]
  D --> N["Notes library"]
  D --> AI["AI assistant"]
  D --> SK["Skill exchange"]
  D --> CH["Chat"]
  D --> NT["Notifications"]
  D --> PR["Profile"]
```

## 2. Registration and verification (UC-01, UC-02, UC-17)

```mermaid
flowchart TD
  A["Open register: choose Student or Faculty"] --> B["Fill form"]
  B --> C["Server validates, creates account, emails OTP"]
  C --> D{"Correct OTP before expiry?"}
  D -- No --> E["Error, resend code, attempt limit"]
  E --> D
  D -- Yes --> F["verification_status = email_verified"]
  F --> G["Admin ID verification queue: pending"]
  G --> H{"Admin decision"}
  H -- Approve --> I["verified: full access"]
  H -- Reject --> J["rejected: notified with reason"]
```
Pending-account access limits: DEC-22. Faculty verification method: DEC-07.

## 3. Login (UC-03)

```mermaid
flowchart TD
  A["Submit identifier + password"] --> B{"Credentials valid?"}
  B -- No --> X["Generic error"]
  B -- Yes --> C{"account_status"}
  C -- "blocked / suspended" --> Y["Denied: show reason (FR-06)"]
  C -- "active / restricted" --> D["Issue access + refresh tokens"]
  D --> E["Redirect by role to dashboard"]
```
Admin/moderator use `/admin/login` only; student/faculty credentials are rejected there and vice versa.

## 4. Notes: upload → approval → use (UC-05, 06, 07)

```mermaid
stateDiagram-v2
  [*] --> pending: uploader submits (FR-13)
  pending --> approved: admin/moderator approves
  pending --> rejected: reject with reason
  approved --> [*]: visible, searchable, indexed for AI
  rejected --> [*]: uploader notified with reason
```

```mermaid
flowchart LR
  U["Upload form: file + course/teacher/semester/section"] --> V["Validate type + size + scan"]
  V --> P["Saved as pending"]
  P --> Q["Admin queue"]
  Q --> N["Notify uploader"]
  N --> B["Approved: Browse, search, filter"]
  B --> O["Open resource (view logged)"]
  O --> DL["Download (logged)"]
  O --> RV["Rate / review"]
  O --> AIA["Ask AI about this note"]
  O --> RP["Report"]
```

## 5. Skill exchange (UC-08, 09, 10)

```mermaid
stateDiagram-v2
  [*] --> open: learner creates request (direct or public)
  open --> accepted: direct recipient accepts
  open --> declined: direct recipient declines
  open --> mentor_selected: public: learner selects a volunteer
  accepted --> scheduled: session proposed and confirmed
  mentor_selected --> scheduled: session proposed and confirmed
  scheduled --> completed: session completed (DEC-23)
  open --> cancelled
  accepted --> cancelled
  mentor_selected --> cancelled
  completed --> [*]: learner reviews mentor
```

```mermaid
sequenceDiagram
  participant L as Learner
  participant P as Platform
  participant V as Volunteers
  participant M as Mentor
  L->>P: Create request (public)
  P-->>V: Visible in feed
  V->>P: Volunteer (many allowed)
  P-->>L: Notify new volunteer
  L->>P: View volunteer profiles, select one
  P-->>M: Notify selected
  L->>M: Chat to agree time and mode
  M->>P: Propose session (online / in-person)
  P-->>P: If online: generate Meet link (DEC-06)
  M-->>L: Session confirmed, reminders (DEC-20)
  Note over L,M: Session happens
  L->>P: Mark complete (per DEC-23) and rate mentor
  P-->>M: Reputation updated (DEC-11)
```

Direct request: skip volunteer steps; recipient accepts/declines. In-person sessions show safe-meeting guidance (BR-S07).

## 6. AI assistant (UC-11, 12 …)

```mermaid
flowchart TD
  S["Choose source"] --> A["Approved note"]
  S --> B["Upload private note"]
  B --> I["Extract + index (private, owner-only)"]
  A --> M["Choose action"]
  I --> M
  M --> QA["Ask question"]
  M --> SU["Summary / easy explanation"]
  M --> QZ["Quiz (MVP)"]
  M --> FC["Flashcards (stretch)"]
  M --> VV["Viva (stretch)"]
  M --> ET["Exam topics (advisory)"]
  M --> NC["Note checker"]
  QA --> R["Answer + citations or 'not found'"]
  SU --> R
  QZ --> R
  FC --> R
  VV --> R
  ET --> R
  NC --> R
  R --> H["Saved in my AI history"]
```

## 7. Reports and moderation (UC-13, 14)

```mermaid
flowchart TD
  A["User: Report post / note / user"] --> B["Reason + screenshot"]
  B --> C["Report: open"]
  C --> D["Admin reviews evidence"]
  D --> E{"Decision"}
  E -- Dismiss --> F["status dismissed"]
  E -- Warn --> G["moderation_action warn + notify user"]
  E -- Restrict --> H["account_status restricted"]
  E -- Block --> I["account_status blocked, reason shown at login"]
```

## 8. Research assistance (UC-15, PLANNED)

```mermaid
sequenceDiagram
  participant F as Faculty
  participant P as Platform
  participant S as Student
  F->>P: Post research assistance request
  P-->>S: Visible in feed
  S->>P: Click Interest
  P-->>S: Show faculty email (BR-P02)
  P-->>F: Dashboard notification with student email (DEC-24)
  S->>F: Sends proposal by email
```

## 9. Notifications triggers (FR-59)

| Event | Recipient |
|---|---|
| Resource approved / rejected (+reason) | Uploader |
| Direct skill request received | Recipient |
| New volunteer | Learner |
| Mentor selected | Mentor / volunteers |
| Session proposed / confirmed / changed / reminder | Participants |
| Research interest | Faculty |
| Warning / restriction / block | Affected user |
| New chat message | Recipient |
| New pending approval / report | Admin (dashboard counts) |

## 10. Cross-cutting UI states (all flows)
Loading · empty · error (with retry) · unauthorised (redirect to login) · forbidden (role) · blocked/suspended message · AI unavailable.
