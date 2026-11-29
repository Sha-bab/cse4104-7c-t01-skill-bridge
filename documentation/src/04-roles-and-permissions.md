# 04 — Roles and Permissions

> Roles from SRS §4 (Admin, Student, Faculty) plus **Moderator** from the Use Case Diagram (DEC-04). Alumni (SRS §1.1) has no defined permissions (DEC-03) and is **not** modelled.
> Use-case-diagram rules: **User (abstract)** generalises Student and Faculty → both inherit every shared use case. **Admin generalises Moderator** → Admin inherits all Moderator permissions.

## 1. Roles

| Role value | Who | Login | Notes |
|---|---|---|---|
| `student` | Verified student | Student/faculty login (ID or email + password) | Primary learner/contributor |
| `faculty` | Verified teacher | Email + password | Academic mentor |
| `moderator` | Staff (DEC-04) | Admin panel | Approve/reject notes, handle reports |
| `admin` | Platform manager | **Separate admin panel**, admin email + password | Everything moderator can + user/course/stat management |
| (anonymous) | Not signed in | — | Only registration, login, OTP verification |

Account status `suspended`/`blocked` overrides role: no login (BR-A08).
Pending-verification accounts: limits undefined (DEC-22). Until decided, **default-deny** protected features for `verification_status != verified` except profile completion and verification flow.

## 2. Permission matrix

Legend: ✅ allowed · ❌ denied · 🔸 own items only · ⏳ planned/depends on DEC

### Authentication and profile
| Capability | Anon | Student | Faculty | Moderator | Admin |
|---|---|---|---|---|---|
| Register / verify email (OTP) | ✅ | — | — | — | — |
| Log in (student/faculty page) | ✅ | ✅ | ✅ | ❌ | ❌ |
| Log in (admin panel) | ❌ | ❌ | ❌ | ✅ | ✅ |
| Change own password | ❌ | ✅ | ✅ | ✅ | ✅ |
| Edit own profile (name, bio, photo) | ❌ | ✅ | ✅ | ❌ | ❌ |
| Manage own skills offered/wanted, project links | ❌ | ✅ | ⏳ | ❌ | ❌ |
| Edit department/expertise/achievements | ❌ | ❌ | ✅ | ❌ | ❌ |
| View another user's public profile (no email/ID) | ❌ | ✅ | ✅ | ✅ | ✅ |
| Request account deletion | ❌ | ✅ | ✅ | ⏳ | ⏳ |

### Notes / resources
| Capability | Anon | Student | Faculty | Moderator | Admin |
|---|---|---|---|---|---|
| Upload note/video (→ pending) | ❌ | ✅ | ✅ | ❌ | ❌ |
| Browse/search/view/download **approved** | ❌ | ✅ | ✅ | ✅ | ✅ |
| See own pending/rejected items + rejection reason | ❌ | 🔸 | 🔸 | — | — |
| View view/download stats of own resources | ❌ | 🔸 (FR-15) | 🔸 (FR-45) | ❌ | ✅ (FR-56) |
| Rate/review a resource | ❌ | ✅ (DEC-01) | ✅ (DEC-01) | ❌ | ❌ |
| Approve/reject pending resource | ❌ | ❌ | ❌ | ✅ | ✅ |
| Add courses, add faculty/tutors to courses | ❌ | ❌ | ❌ | ❌ | ✅ |

### Feed, stars
| Capability | Anon | Student | Faculty | Moderator | Admin |
|---|---|---|---|---|---|
| Create feed post | ❌ | ✅ | ✅ | ⏳ | ✅ (incl. PDFs/images/videos, skill requests) |
| Comment on posts | ❌ | ✅ | ✅ | ⏳ | ✅ |
| Star others' notes/posts (not own) | ❌ | ✅ | ✅ | ❌ | ❌ |
| View own total stars | ❌ | ✅ | ✅ | ❌ | ❌ |
| View leaderboard | ❌ | ✅ | ✅ | ❌ | ✅ |
| Delete own post | ❌ | 🔸 | 🔸 | — | ✅ any |

### Skill exchange and chat
| Capability | Anon | Student | Faculty | Moderator | Admin |
|---|---|---|---|---|---|
| Create direct / public skill request | ❌ | ✅ | ⏳ (UC diagram lists Student) | ❌ | ✅ (request skills, FR-52) |
| Accept/decline direct request | ❌ | ✅ (recipient) | ⏳ | ❌ | ❌ |
| Volunteer for public request | ❌ | ✅ | ⏳ | ❌ | ❌ |
| Select mentor (own request) | ❌ | 🔸 | ⏳ | ❌ | ❌ |
| Propose/confirm session, generate Meet link | ❌ | 🔸 participants | ⏳ | ❌ | ❌ |
| Rate/review mentor after completed session | ❌ | 🔸 learner only | ⏳ | ❌ | ❌ |
| Chat | ❌ | ✅ | ✅ | ❌ | ❌ |
| Read **another** pair's chat | ❌ | ❌ | ❌ | ❌ | ❌ (NFR-10; any admin access to chats requires a new decision) |
| Oversee skill-share history, ratings, reviews | ❌ | ❌ | ❌ | ❌ | ✅ (FR-57) |

> The Use Case Diagram places skill-exchange use cases under **Student** only. Faculty participation is marked ⏳; confirm if faculty may be mentors/learners.

### AI assistant
| Capability | Anon | Student | Faculty | Moderator | Admin |
|---|---|---|---|---|---|
| Upload private note to AI | ❌ | ✅ | ✅ | ❌ | ❌ |
| Q&A / summary / quiz on approved or own notes | ❌ | ✅ | ✅ | ❌ | ❌ |
| Flashcards, viva, exam topics, note checker | ❌ | ✅ | ✅ | ❌ | ❌ |
| Read other users' AI interactions/private notes | ❌ | ❌ | ❌ | ❌ | ❌ |
| Teacher AI tools (slides, exam questions, export) | ❌ | ❌ | ✅ `LATER` | ❌ | ❌ |

### Faculty-specific
| Capability | Student | Faculty | Admin |
|---|---|---|---|
| Offer class / arrange seminar | ❌ | ✅ | ❌ |
| Post research-assistance request | ❌ | ✅ | ❌ |
| Search eligible students | ❌ | ✅ | ❌ |
| Click "Interest" on research post | ✅ | ❌ | ❌ |
| Receive interest notification (student email) | ❌ | ✅ | ❌ |
| Answer student queries / discussions | ❌ | ✅ | ❌ |

### Moderation and administration
| Capability | Student | Faculty | Moderator | Admin |
|---|---|---|---|---|
| Report post/note/user (reason + screenshot) | ✅ | ✅ | ✅ | ✅ |
| View reports + evidence | ❌ | ❌ | ✅ | ✅ |
| Handle/dismiss report | ❌ | ❌ | ✅ | ✅ |
| Warn / restrict / block user | ❌ | ❌ | ❌ | ✅ |
| Suspend / remove accounts; view all users/faculty | ❌ | ❌ | ❌ | ✅ |
| View restricted accounts + reasons | ❌ | ❌ | ❌ | ✅ |
| Verify institutional ID (FR-G01) | ❌ | ❌ | ❌ | ✅ |
| Manage moderators | ❌ | ❌ | ❌ | ✅ |
| Dashboard + platform statistics | ❌ | ❌ | ⏳ summary | ✅ |

Diagram detail: "Warn / restrict / block user" extends "Handle reports" and sits on the Admin side; "Manage users, faculty & moderators" is Admin-only.

## 3. Enforcement rules
1. **Deny by default.** Each route declares allowed roles; no declaration = reject.
2. Role is read from the verified JWT **and** re-checked against `account_status` on sensitive actions.
3. Ownership checks (🔸) are done in the **service layer**, not only the route.
4. Admin panel routes (`/api/v1/admin/*`) accept only `admin`/`moderator` tokens issued by the admin login.
5. Public profile serializer **never** includes `email`, `institutional_id` (NFR-18), except the research-interest flow (BR-P02).
6. Every row in this matrix needs a test (see `plan.md` §4).
