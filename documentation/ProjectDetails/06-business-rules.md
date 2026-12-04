# 06 — Business Rules (MVP)

> Rules the backend **must enforce** regardless of UI. Rule IDs are **stable**: gaps in numbering are cut rules. Decisions: `00-index-and-conventions.md` §6.

## 1. Accounts and verification (BR-A)

| ID | Rule | Source |
|---|---|---|
| BR-A01 | Only authenticated users may access protected features. | SRS |
| BR-A02 | Student registration requires name, university email, institutional ID, password, department, semester. | FR-01 |
| BR-A03 | Faculty registration requires name, university email, password, department; profile adds expertise and achievements. | FR-02 |
| BR-A04 | Email ownership is proven by a one-time code sent to the university email. Codes are stored **hashed**, expire, and have an attempt limit. Email must match `ALLOWED_EMAIL_DOMAINS` (DEC-08). | UC-01 |
| BR-A05 | After OTP, `is_email_verified = true` while `verification_status` stays `pending` until an admin approves/rejects. Applies to **students and faculty** (DEC-07). | UC-01 |
| BR-A06 | Accounts with `verification_status != verified` are limited per DEC-22. | UC-02 |
| BR-A07 | Admins log in only via the **separate admin panel**. Admin accounts come from the seed script. | FR-05, DEC-16 |
| BR-A08 | `suspended` / `blocked` accounts **cannot log in** (or call protected routes); the response shows `restriction_reason`. | FR-06 |
| BR-A09 | Changing a password requires the current password. | FR-07 |
| BR-A10 | Passwords are bcrypt-hashed; never stored or logged in plain text. | NFR-05 |
| BR-A11 | Admin sessions expire after inactivity. | NFR-08 |

## 2. Notes (BR-R)

| ID | Rule | Source |
|---|---|---|
| BR-R01 | Every upload is created with `approval_status = pending`. | FR-13 |
| BR-R02 | Only `approved` resources appear in the library, search, and the **public** AI index. | SRS |
| BR-R03 | Only admin can approve/reject. Rejection **requires a reason**. The uploader is notified of either outcome. | FR-14, 51 |
| BR-R04 | The decision is auditable: `reviewed_by` and `reviewed_at` recorded. | UC-06 |
| BR-R05 | Approved resources can be viewed/downloaded by **signed-in, verified** users. | Proposal |
| BR-R08 | Resources are tied to a course (→ department, semester) and optionally teacher and section. | DEC-09 |
| BR-R09 | Only PDF, ≤ `MAX_UPLOAD_MB`, verified by MIME **and** magic bytes; random storage keys. | DEC-05, NFR-09 |
| BR-R10 | Reviews only on `approved` resources; one review per user per resource (editable); uploader cannot review own. | DEC-01 |

## 4. Skill exchange (BR-S)

| ID | Rule | Source |
|---|---|---|
| BR-S01 | Skill requests are **public** only in MVP; they appear on the "Open requests" page. | DEC-19 |
| BR-S03 | A request may receive **multiple volunteers**; the **learner** views their public profiles and selects **exactly one** mentor. | UC-09 |
| BR-S04 | A user cannot volunteer on their own request; one volunteer record per user per request. Faculty cannot volunteer or request (MVP). | derived |
| BR-S05 | A session is created directly as `scheduled` by either participant with date/time, mode (`online`/`in_person`), and a pasted meeting link (online) or location (in person). | FR-24, DEC-06 |
| BR-S07 | In-person sessions show safe-meeting guidance in the UI. | Proposal 4F |
| BR-S08 | Chat is between learner and selected mentor only; opens when the mentor is selected. Private to participants. | FR-25, NFR-10 |
| BR-S09 | Either participant can mark a **scheduled** session `completed`. **Only the learner** can review, **only after** `completed`, once per session. | DEC-23, DEC-01 |
| BR-S10 | Mentor rating shown on profile = average and count of their `session_review` ratings (computed, no stored score). | DEC-11 |

## 5. AI assistant (BR-AI)

| ID | Rule | Source |
|---|---|---|
| BR-AI01 | Q&A answers come **only** from approved notes or the user's own private notes, with **citations**. | UC-11 |
| BR-AI02 | If retrieval finds no relevant content, return "not found"; do **not** answer from general knowledge. | Proposal |
| BR-AI03 | **Private notes stay private**: never shown to others, never in the shared index. | NFR-20 |
| BR-AI05 | AI interactions/outputs are stored against the user and visible only to them. | UC-11 |
| BR-AI06 | Typical-length notes get a response within 15 s. | NFR-03 |
| BR-AI07 | External AI failures degrade gracefully (clear error + retry). | SRS §3.7 |

## 7. Privacy (BR-P)

| ID | Rule | Source |
|---|---|---|
| BR-P01 | Email and institutional ID are never shown to other users. | NFR-18 |
| BR-P03 | Responses never include `password_hash`, `otp_hash` or tokens. | NFR-05 |

## 8. State machines

> Transitions not listed are forbidden → `422 INVALID_STATE`.

### 8.1 Resource `approval_status`
```
pending ──approve──▶ approved
pending ──reject(reason)──▶ rejected
```
A rejected resource is not re-opened; the uploader uploads a new one.

### 8.2 Account `account_status`
```
active ──suspend──▶ suspended ──reinstate──▶ active
active/suspended ──block──▶ blocked ──reinstate──▶ active
```
`suspended` and `blocked` cannot log in; both require a reason.

### 8.3 `verification_status` (`is_email_verified` flag + admin ID status)
```
is_email_verified: false ──OTP ok──▶ true (verification_status: pending)
pending ──admin approves ID──▶ verified
pending ──admin rejects ID (verification_reject_reason)──▶ rejected
```

### 8.4 Skill request `status`
```
open ──learner selects mentor──▶ mentor_selected ──session completed──▶ completed
open / mentor_selected ──learner cancels──▶ cancelled
```

### 8.5 Volunteer `status`
`pending → selected | declined | withdrawn` (on selection, the chosen one becomes `selected`, others `declined`).

### 8.6 Session `status`
```
scheduled ──either participant completes──▶ completed
scheduled ──cancel──▶ cancelled
```
Either participant can create, edit, complete, or cancel a `scheduled` session (cancelling leaves the request `mentor_selected` so a new session can be arranged).
