# 01 — Business Rules

> Rules the backend **must enforce** regardless of UI. Each rule lists its source. Rules marked **[DEC-xx]** depend on an open decision (see `00` §6).
> Status enum values below are *proposed* until confirmed; the SRS only fixes `Pending / Approved / Rejected` for resources.

## 1. Accounts and verification (BR-A)

| ID | Rule | Source |
|---|---|---|
| BR-A01 | Only authenticated users may access protected features. | SRS constraints |
| BR-A02 | Student registration requires name, email, institutional (student) ID, password. | FR-01 |
| BR-A03 | Faculty registration requires email, password, department; profile adds expertise and achievements. | FR-02, UC-02 |
| BR-A04 | Email ownership is proven by a one-time code sent to the university email. Codes are stored **hashed** (`otp_hash`). | Proposal 4A, UC-01, ER |
| BR-A05 | After OTP, the account is created with institutional verification **pending** until an admin completes the ID check. | UC-01 |
| BR-A06 | Access for pending accounts is limited "according to verification status". **[DEC-22]** | UC-02 |
| BR-A07 | Admins log in only via the **separate admin panel** with admin email/password. | FR-05, FR-46, NFR-08 |
| BR-A08 | Suspended or blocked accounts **cannot log in**; the login response shows the reason. | FR-06 |
| BR-A09 | Changing a password requires verifying the current password. | FR-07 |
| BR-A10 | Passwords are hashed with bcrypt, never stored or logged in plain text. | NFR-05 |
| BR-A11 | Admin sessions expire after inactivity. | NFR-08 |
| BR-A12 | A user may request deletion of their account and personal data. **[DEC-21]** | NFR-19 |
| BR-A13 | Admin/moderator accounts are not self-registered. **[DEC-16]** | — |

## 2. Resources / Notes (BR-R)

| ID | Rule | Source |
|---|---|---|
| BR-R01 | Every upload is created with `approval_status = pending`. | FR-13, UC-05 |
| BR-R02 | Only `approved` resources appear in the public Note Sharing library, search, feed, and AI shared index. | SRS constraints |
| BR-R03 | Only admin (and moderator, **[DEC-04]**) can approve/reject. A rejection **requires a reason**, and the uploader is notified of either outcome. | FR-14, FR-51 |
| BR-R04 | The approval outcome is auditable: `reviewed_by` (+ decision time `[ADD]`) is recorded. | UC-06, ER |
| BR-R05 | Approved resources can be viewed/downloaded by **signed-in** users. | Proposal 4C |
| BR-R06 | Every view and download creates a `resource_interaction` record; counts are derived from it. | FR-61, UC-07 |
| BR-R07 | An uploader can see view/download counts for their own resources (users **and** faculty viewers). Faculty can see stats for resources they share. | FR-15, FR-45 |
| BR-R08 | Uploads are organised by course (course code), teacher, department, semester, section. **[DEC-09]** | Proposal 4C, objective 4 |
| BR-R09 | Allowed types and size limits are enforced and files scanned/sanitised. **[DEC-05]** | NFR-09 |
| BR-R10 | Rating/reviewing applies only to eligible (approved) resources. Duplicate policy **[DEC-01]**. | SRS constraints |
| BR-R11 | Users can report wrong, copyrighted or inappropriate content. | Proposal 4C, FR-33 |

## 3. Feed, stars, leaderboard (BR-F)

| ID | Rule | Source |
|---|---|---|
| BR-F01 | Users (and faculty, admin) can create global-feed posts; admin may post PDFs/images/videos and request skills. | FR-17, 38, 52 |
| BR-F02 | A user can star notes/feed resources posted by **other** users (no self-star). One star per giver per target (unique). | FR-18 (derived uniqueness) |
| BR-F03 | A user sees their own total stars received (notes + posts). | FR-19 |
| BR-F04 | Leaderboard ranks users by total stars; faculty also receive stars. **[DEC-12, DEC-02]** | FR-20, FR-40 |

## 4. Skill exchange (BR-S)

| ID | Rule | Source |
|---|---|---|
| BR-S01 | A skill request is either `direct` (to one recipient) or `public` (visible in global feed). | FR-21, 22, UC-08 |
| BR-S02 | A recipient of a **direct** request can accept or decline. | FR-23 |
| BR-S03 | A **public** request can receive **multiple volunteers**; the **learner** views volunteer profiles and selects exactly one mentor. | UC-09, SRS constraints |
| BR-S04 | A user cannot volunteer for their own request (derived). Volunteer once per request (unique `request_id + volunteer_id`). | derived |
| BR-S05 | A session is proposed with date, time, mode (`online`/`in_person`) and location or meeting link. | FR-24 |
| BR-S06 | Online sessions use a Google Meet link. **[DEC-06]** | Proposal 4E, diagram |
| BR-S07 | In-person sessions show safe-meeting guidance. | Proposal 4F |
| BR-S08 | Participants (learner and mentor) can text-chat. Private chats visible only to participants. | FR-25, NFR-10 |
| BR-S09 | Only the **learner** can rate/review the mentor, and only after the session is `completed`. **[DEC-23, DEC-01]** | FR-26, SRS constraints |
| BR-S10 | Mentor reputation updates only from valid feedback tied to a completed session. **[DEC-11]** | SRS constraints |
| BR-S11 | Learners can also be blocked/reported by participants. | Proposal 4F |

## 5. AI assistant (BR-AI)

| ID | Rule | Source |
|---|---|---|
| BR-AI01 | Q&A answers come from **approved course notes or the user's own private notes** and include **source citations**. | Proposal 4D, UC-11 |
| BR-AI02 | If retrieval finds no relevant content, the AI says it cannot answer from the notes rather than inventing. | Proposal ("Grounded answers") |
| BR-AI03 | **Private notes stay private**: used only to serve the uploader, never shown to others, never in the shared index — unless the user separately submits them as a resource. | NFR-20, SRS constraints |
| BR-AI04 | **Exam-topic suggestions are advisory** and must be labelled as not guaranteed exam content. | SRS constraints |
| BR-AI05 | Each AI interaction/output is stored against the user (`ai_interaction`, `ai_output`) and visible only to that user. | UC-11, ER |
| BR-AI06 | Typical-length notes get a response within 15 s. | NFR-03 |
| BR-AI07 | AI features depend on an external API; failures must degrade gracefully (clear error, retry). | SRS §3.7 |

## 6. Moderation and safety (BR-M)

| ID | Rule | Source |
|---|---|---|
| BR-M01 | A report requires a reason; a screenshot is attached as evidence where applicable. | FR-33, UC-13 |
| BR-M02 | Report screenshots are visible only to authorised parties (admin/moderator). | NFR-10 |
| BR-M03 | Admin outcome per report: **warn**, **restrict**, **block**, or **dismiss/revoke**. Each is recorded in `moderation_action` with admin, target user, type, reason. | FR-53, UC-14 |
| BR-M04 | Restricted/blocked users and their reasons are viewable by admin. Reason shown at login when blocked/suspended. | FR-49, FR-06 |
| BR-M05 | Admins can suspend and remove accounts. | FR-48 |
| BR-M06 | Admin can oversee skill-share history, ratings and reviews. | FR-57 |

## 7. Privacy (BR-P)

| ID | Rule | Source |
|---|---|---|
| BR-P01 | Email and institutional ID are not shown to other users, except where a feature requires it. | NFR-18 |
| BR-P02 | **Research-interest exception:** on "Interest", the student is shown the faculty email; faculty gets a dashboard notification with the student's email, subject to consent/privacy settings. **[DEC-24]** | FR-43/44, UC-15 |
| BR-P03 | Responses never include `password_hash`, `otp_hash`, or tokens. | NFR-05 (derived) |

## 8. State machines

> Values are proposed unless noted. Transitions not listed are forbidden.

### 8.1 Resource `approval_status` *(values fixed by SRS)*
```
pending ──approve──▶ approved
pending ──reject(reason)──▶ rejected
```
Re-submission of a rejected resource: not specified (treat as new resource).

### 8.2 Account `account_status` *(proposed)*
```
active ──suspend──▶ suspended ──reinstate──▶ active
active ──restrict──▶ restricted ──lift──▶ active
active/restricted/suspended ──block──▶ blocked
any ──remove──▶ removed
```
`suspended` and `blocked` cannot log in (BR-A08). `restricted` can log in with limited actions (**definition of limits: DEC-22/BR-M04**).

### 8.3 `verification_status` *(proposed)*
```
unverified ──OTP ok──▶ email_verified ──admin approves ID──▶ verified
email_verified ──admin rejects ID──▶ rejected
```

### 8.4 Skill request `status` *(proposed)*
```
open ──direct: recipient accepts──▶ accepted ──session scheduled──▶ scheduled ──complete──▶ completed
open ──direct: recipient declines──▶ declined
open ──public: learner selects mentor──▶ mentor_selected ──session scheduled──▶ scheduled ──▶ completed
open/mentor_selected/accepted ──learner cancels──▶ cancelled
```

### 8.4a Volunteer `status` *(proposed)*: `pending → selected | not_selected | withdrawn`

### 8.5 Session `status` *(proposed)*
```
proposed ──other party confirms──▶ confirmed ──mark complete [DEC-23]──▶ completed ──review──▶ (review stored)
proposed/confirmed ──cancel──▶ cancelled
```

### 8.6 Report `status` *(proposed)*: `open → resolved` (with a `moderation_action`) or `open → dismissed`.

### 8.7 Research interest `status` *(proposed)*: `submitted → reviewed`.
