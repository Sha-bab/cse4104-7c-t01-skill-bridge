# 11 — App Flow (MVP)

> User journeys and state diagrams. Rule IDs → `06-business-rules.md`; use cases → `09-use-cases.md`.

## 1. Navigation map

| Role | Entry | Home | Primary navigation |
|---|---|---|---|
| Anonymous | `/`, `/register`, `/login` | — | Register, Login |
| Student | `/login` | Dashboard | Dashboard · Notes · AI Assistant · Skill Exchange · Chat · Notifications · Profile |
| Faculty | `/login` | Dashboard | Dashboard · My Notes · Notes · AI Assistant · Notifications · Profile |
| Admin | `/admin/login` (separate, not linked from public UI) | Admin dashboard | Dashboard · Verifications · Note Approvals · Users · Courses & Teachers |

```mermaid
flowchart TD
  L["Landing"] --> R["Register"]
  L --> LG["Login"]
  L --> AL["Admin login (separate)"]
  LG --> D["Dashboard"]
  AL --> AD["Admin dashboard"]
  D --> N["Notes library"]
  D --> AI["AI assistant"]
  D --> SK["Skill exchange"]
  D --> CH["Chat"]
  D --> NT["Notifications"]
  D --> PR["Profile"]
```

## 2. Registration and verification (UC-01, 02, 17)

```mermaid
flowchart TD
  A["Choose Student or Faculty"] --> B["Fill form"]
  B --> C["Server validates, creates account, emails OTP"]
  C --> D{"Correct OTP before expiry?"}
  D -- No --> E["Error, resend, attempt limit"]
  E --> D
  D -- Yes --> F["email_verified"]
  F --> G["Admin ID queue: pending"]
  G --> H{"Admin decision"}
  H -- Approve --> I["verified: full access"]
  H -- Reject --> J["rejected: notified with reason"]
```
Pending users see only the verification-status page, profile edit and change password (DEC-22).

## 3. Login (UC-03)

```mermaid
flowchart TD
  A["Submit identifier + password"] --> B{"Credentials valid?"}
  B -- No --> X["Generic error"]
  B -- Yes --> C{"account_status"}
  C -- "suspended / blocked" --> Y["Denied: show reason"]
  C -- active --> D["Issue tokens, redirect by role"]
```
Admin uses `/admin/login` only; student/faculty credentials are rejected there and vice versa.

## 4. Notes (UC-05, 06, 07)

```mermaid
stateDiagram-v2
  [*] --> pending: uploader submits
  pending --> approved: admin approves
  pending --> rejected: admin rejects with reason
  approved --> [*]: visible, searchable, indexed for AI
  rejected --> [*]: uploader notified with reason
```

```mermaid
flowchart LR
  U["Upload PDF + course/teacher/section"] --> V["Validate type, size, magic bytes"]
  V --> P["Saved pending"]
  P --> Q["Admin queue"]
  Q --> N["Notify uploader"]
  N --> B["Approved: browse, filter"]
  B --> O["Open note"]
  O --> DL["Download"]
  O --> RV["Rate / review"]
  O --> AIA["Ask AI about this note"]
```

## 5. Skill exchange (UC-08, 09, 10)

```mermaid
stateDiagram-v2
  [*] --> open: learner posts request
  open --> mentor_selected: learner selects a volunteer
  mentor_selected --> scheduled: session confirmed
  scheduled --> completed: session completed
  open --> cancelled
  mentor_selected --> cancelled
  scheduled --> cancelled
  completed --> [*]: learner reviews mentor
```

```mermaid
sequenceDiagram
  participant L as Learner
  participant P as Platform
  participant V as Volunteers
  participant M as Mentor
  L->>P: Post request
  P-->>V: Listed on Open requests
  V->>P: Volunteer (many allowed)
  P-->>L: Notify new volunteer
  L->>P: View profiles, select one
  P-->>M: Notify selected; chat opens
  L->>M: Chat to agree time and mode
  M->>P: Propose session (pasted link or location)
  L->>P: Confirm
  Note over L,M: Session happens
  L->>P: Mark complete (either party can) and review mentor
```

## 6. AI assistant (UC-11, 12)

```mermaid
flowchart TD
  S["Choose source"] --> A["Approved note"]
  S --> B["Upload private PDF"]
  B --> I["Extract + index (private, owner-only)"]
  A --> M["Choose action"]
  I --> M
  M --> QA["Ask question"]
  M --> SU["Summary"]
  M --> QZ["Quiz"]
  QA --> R["Answer + citations or 'not found'"]
  SU --> R
  QZ --> R
  R --> H["Saved in my AI history"]
```

## 7. Notification triggers (FR-59)

| Event | Recipient |
|---|---|
| ID verification approved / rejected (+reason) | User |
| Note approved / rejected (+reason) | Uploader |
| New volunteer | Learner |
| Mentor selected | Mentor |
| Session proposed / confirmed / rescheduled / cancelled / completed | Other participant |
| New chat message | Recipient |
| Account suspended / blocked / reinstated | User |

Admin sees pending counts on the dashboard (no notification rows).

## 8. Cross-cutting UI states
Loading · empty · error (with retry) · unauthorised (redirect to login) · forbidden · `NOT_VERIFIED` · blocked/suspended message · AI unavailable.
