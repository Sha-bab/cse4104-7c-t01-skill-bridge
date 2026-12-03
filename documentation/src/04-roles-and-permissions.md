# 04 — Roles and Permissions (MVP)

> Three roles only: `student`, `faculty`, `admin` (SRS §4). Moderator and alumni are out of scope (DEC-03, DEC-04).

## 1. Roles

| Role | Login | Notes |
|---|---|---|
| `student` | Student/faculty login (student ID or email + password) | Primary learner/contributor |
| `faculty` | Student/faculty login (email + password) | Uploads notes, uses AI; **does not** take part in skill exchange (MVP) |
| `admin` | Separate admin panel (admin email + password) | Verifications, approvals, users, courses. Created by seed script only |
| anonymous | — | Register, verify email, login only |

- `suspended` / `blocked` accounts cannot log in (BR-A08).
- Pending-verification accounts (`verification_status != verified`): can log in, see the verification-status page, edit profile, change password. All else → `403 NOT_VERIFIED` (DEC-22).

## 2. Permission matrix

Legend: ✅ allowed · ❌ denied · 🔸 own items only

### Accounts and profile
| Capability | Anon | Student | Faculty | Admin |
|---|---|---|---|---|
| Register / verify email | ✅ | — | — | — |
| Login (student/faculty page) | ✅ | ✅ | ✅ | ❌ |
| Login (admin panel) | ❌ | ❌ | ❌ | ✅ |
| Change own password | ❌ | ✅ | ✅ | ✅ |
| Edit own profile (name, bio, photo, semester/section) | ❌ | ✅ | ✅ | ❌ |
| Edit department / expertise / achievements | ❌ | ❌ | ✅ | ❌ |
| Manage own skills offered/wanted | ❌ | ✅ | ❌ | ❌ |
| View public profile (no email/ID) | ❌ | ✅ | ✅ | ✅ |

### Notes
| Capability | Anon | Student | Faculty | Admin |
|---|---|---|---|---|
| Upload PDF (→ pending) | ❌ | ✅ | ✅ | ❌ |
| Browse / download **approved** | ❌ | ✅ | ✅ | ✅ |
| See own pending/rejected + rejection reason | ❌ | 🔸 | 🔸 | — |
| Review/rate a resource (not own) | ❌ | ✅ | ✅ | ❌ |
| Approve / reject pending | ❌ | ❌ | ❌ | ✅ |
| Manage courses and teachers | ❌ | ❌ | ❌ | ✅ |

### Skill exchange and chat
| Capability | Anon | Student | Faculty | Admin |
|---|---|---|---|---|
| Create public skill request | ❌ | ✅ | ❌ | ❌ |
| Browse open requests | ❌ | ✅ | ❌ | ❌ |
| Volunteer (not own request, once) | ❌ | ✅ | ❌ | ❌ |
| Select mentor | ❌ | 🔸 learner | ❌ | ❌ |
| Propose / confirm / cancel session | ❌ | 🔸 participants | ❌ | ❌ |
| Mark session complete | ❌ | 🔸 participants | ❌ | ❌ |
| Review mentor (completed session) | ❌ | 🔸 learner | ❌ | ❌ |
| Chat | ❌ | 🔸 participants | ❌ | ❌ |
| Read another pair's chat | ❌ | ❌ | ❌ | ❌ |

### AI assistant
| Capability | Anon | Student | Faculty | Admin |
|---|---|---|---|---|
| Upload private note | ❌ | ✅ | ✅ | ❌ |
| Q&A / summary / quiz on approved or own note | ❌ | ✅ | ✅ | ❌ |
| Read another user's AI history / private notes | ❌ | ❌ | ❌ | ❌ |

### Administration
| Capability | Student | Faculty | Admin |
|---|---|---|---|
| Dashboard counts | ❌ | ❌ | ✅ |
| Approve / reject ID verification | ❌ | ❌ | ✅ |
| List users; suspend / block / reinstate (with reason) | ❌ | ❌ | ✅ |

## 3. Enforcement rules
1. **Deny by default.** Every route declares allowed roles.
2. Role comes from the verified JWT and is re-checked against `account_status` on sensitive actions.
3. Ownership/participant checks (🔸) live in the **service layer**.
4. `/api/v1/admin/*` accepts only `admin` tokens issued by the admin login.
5. Public profile serializer **never** includes `email` or `institutional_id`.
6. Every matrix row needs a test (`02-plan.md` §6).
