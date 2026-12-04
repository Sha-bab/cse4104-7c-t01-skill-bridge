# 07 — API Specification (MVP)

> **Proposed contract** derived from the FRs (the sources contain no API design). Change this file first, then code.
> Base URL: `/api/v1` · HTTPS REST + Socket.IO.
> Roles: **S** student · **F** faculty · **A** admin · **Any** any authenticated + verified · **Anon** public.
> Unless stated, all non-auth routes require a **verified** account (DEC-22).

## 1. Conventions

**Auth.** `Authorization: Bearer <access_token>`. Refresh token in `httpOnly`, `Secure`, `SameSite` cookie (rotated on use). Admin panel uses `/auth/admin/login` and issues admin-scoped tokens with idle expiry.

**Success** `{ "success": true, "data": {}, "meta": { "page": 1, "limit": 20, "total": 134 } }`
**Error** `{ "success": false, "error": { "code": "ACCOUNT_BLOCKED", "message": "...", "details": { "reason": "..." } } }`

**Status codes:** 200, 201, 204, 400 validation, 401, 403 forbidden/blocked/not verified, 404, 409 duplicate, 413/415 upload, 422 invalid state, 429, 500/502 upstream.
**Pagination** `?page=1&limit=20` (max 100) · **Sort** `?sort=-created_at` · **Search** `?q=` · **Fields** snake_case · **Dates** ISO-8601 UTC.
**Error codes:** `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `ACCOUNT_BLOCKED`, `ACCOUNT_SUSPENDED`, `NOT_VERIFIED`, `NOT_FOUND`, `INVALID_STATE`, `DUPLICATE`, `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `AI_UNAVAILABLE`, `RATE_LIMITED`.
**Rate limits:** strict on auth/OTP; per-user on AI; default elsewhere.

## 2. Auth — `/auth`

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| POST | `/auth/register/student` | Anon | name, email, institutional_id, password, department_id, semester, section → creates account, sends OTP | FR-01 |
| POST | `/auth/register/faculty` | Anon | name, email, password, department_id, expertise, achievements → creates account, sends OTP | FR-02 |
| POST | `/auth/verify-email` | Anon | email + otp → `is_email_verified: true`; ID check `pending` | G02 |
| POST | `/auth/resend-otp` | Anon | rate-limited | G02 |
| POST | `/auth/login` | Anon | `identifier` (email or student ID) + password; 403 `ACCOUNT_BLOCKED/SUSPENDED` with `details.reason` | FR-03/04/06 |
| POST | `/auth/admin/login` | Anon | admin login | FR-05/46 |
| POST | `/auth/refresh` | cookie | new access token | |
| POST | `/auth/logout` | Any* | revoke refresh token (*works for unverified too) | |
| POST | `/auth/change-password` | Any* | `current_password`, `new_password` | FR-07 |

## 3. Users, profile, skills — `/users`

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| GET | `/users/me` | Any* | own account, profile, `verification_status`, `verification_reject_reason?` (*unverified allowed) | FR-08 |
| PATCH | `/users/me` | S,F* | name, bio, semester, section; faculty: department/expertise/achievements | FR-09, 35 |
| PUT | `/users/me/avatar` | S,F | multipart image (PNG/JPEG, size-limited) | FR-09 |
| GET | `/users/me/dashboard` | S,F | my notes, my requests, notifications summary | FR-08 |
| GET | `/users/me/skills` | S | offered + wanted | FR-10, G12 |
| PUT | `/users/me/skills` | S | replace set `[{skill_id, skill_type, proficiency_level}]` | FR-10, G12 |
| GET | `/users/:id` | Any | **public** profile (no email/ID), skills, mentor rating avg + count | NFR-18 |
| GET | `/skills` | Any | skill catalogue `?q=` | FR-60 |
| POST | `/skills` | S | create skill if absent (name normalised, unique) | |

## 4. Academic structure

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| GET | `/departments` | Anon | list (needed at registration) | |
| GET | `/courses` | Any | `?department_id=&semester=&q=` | FR-60 |
| GET | `/courses/:id` | Any | course + its teachers | |
| POST | `/admin/courses` | A | add course | FR-54 |
| PATCH | `/admin/courses/:id` | A | edit course | UC-16 |
| POST | `/admin/courses/:id/teachers` | A | `{faculty_id}` (verified `faculty` user) | FR-55 |
| DELETE | `/admin/courses/:id/teachers/:facultyId` | A | remove teacher from course | FR-55 |

## 5. Notes — `/resources`

| Method | Path | Role | Purpose | FR/BR |
|---|---|---|---|---|
| POST | `/resources` | S,F | multipart: `file` (PDF), `title`, `description?`, `course_id`, `faculty_id?`, `section?` → `pending` | FR-12/13/37, BR-R01 |
| GET | `/resources` | Any | **approved only**; filters `q, course_id, course_code, faculty_id, department_id, semester, section, sort=rating|recent` | FR-60, G16 |
| GET | `/resources/mine` | S,F | own incl. pending/rejected + `rejection_reason` | FR-14 |
| GET | `/resources/:id` | Any | detail (approved; owner may see non-approved) | |
| GET | `/resources/:id/download` | Any | streams PDF from GridFS (approved, or owner) | FR-16 |
| GET | `/resources/:id/reviews` | Any | reviews + average + count | FR-60 |
| PUT | `/resources/:id/reviews` | S,F | upsert own `{star_value, review_text}`; not own resource | UC-07, BR-R10 |

## 6. Skill exchange — `/skill-requests`, `/sessions`

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| POST | `/skill-requests` | S | `{skill_id, topic_description}` → `open`, public | FR-22 |
| GET | `/skill-requests` | S | open requests `?skill_id=&q=` | FR-22 |
| GET | `/skill-requests/mine` | S | my requests (any status) | |
| GET | `/skill-requests/volunteered` | S | requests I volunteered for | |
| GET | `/skill-requests/:id` | S | detail (visible to all students while open; else participants) | |
| POST | `/skill-requests/:id/volunteer` | S | not own; once | G09 |
| DELETE | `/skill-requests/:id/volunteer` | S | withdraw (while `open`) | |
| GET | `/skill-requests/:id/volunteers` | learner | with public profiles | UC-09 |
| POST | `/skill-requests/:id/select-mentor` | learner | `{volunteer_id}` → `mentor_selected`, creates conversation | G10 |
| POST | `/skill-requests/:id/cancel` | learner | | |
| POST | `/sessions` | learner/mentor | `{request_id, session_mode, scheduled_at, meeting_link}` → `scheduled` | FR-24 |
| GET | `/sessions` | participants | `?status=` | |
| GET | `/sessions/:id` | participants | | |
| PATCH | `/sessions/:id` | participants | edit `session_mode`, `scheduled_at`, `meeting_link` (scheduled only) | FR-24 |
| POST | `/sessions/:id/complete` | participants | scheduled only → `completed` (also marks request `completed`) (DEC-23) | FR-26 |
| POST | `/sessions/:id/cancel` | participants | | |
| POST | `/sessions/:id/review` | learner | `{rating, review_text}`; completed only; once | FR-26 |

## 7. Chat — `/conversations` + Socket.IO

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/conversations` | S | my conversations |
| GET | `/conversations/:id/messages` | participant | paginated history |
| POST | `/conversations/:id/messages` | participant | REST fallback send |

Conversations are created automatically on mentor selection.

| Direction | Event | Payload |
|---|---|---|
| client → server | `conversation:join` | `{conversation_id}` (server verifies participation) |
| client → server | `message:send` | `{conversation_id, message_text}` |
| server → client | `message:new` | message object |
| server → client | `notification:new` | notification object |

Auth via access token on connect. Delivery target ≤ 2 s (NFR-04).

## 8. Notifications — `/notifications`

| Method | Path | Purpose |
|---|---|---|
| GET | `/notifications` | `?is_read=` paginated |
| PATCH | `/notifications/:id/read` | |
| POST | `/notifications/read-all` | |

## 9. AI — `/ai` (details in `10-ai-integration-spec.md`)

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| POST | `/ai/private-notes` | S,F | multipart PDF → `ai_interaction` (`private_upload`); indexes private chunks (async; poll `index_status`) | FR-27 |
| POST | `/ai/ask` | S,F | `{question, source_type, resource_id? \| interaction_id?, course_id?}` → grounded answer + citations | FR-27, G13 |
| POST | `/ai/interactions` | S,F | `{interaction_type: summary\|quiz, source_type, resource_id? \| interaction_id?, options{count?}}` | FR-28, 29 |
| GET | `/ai/interactions` | S,F | own history | |
| GET | `/ai/interactions/:id` | owner | thread with outputs | |
| DELETE | `/ai/interactions/:id` | owner | delete thread + private chunks/files | NFR-20 |

Q&A response:
```json
{ "success": true, "data": { "answer": "...", "grounded": true,
  "citations": [ { "resource_id": "…", "title": "…", "page": 3, "chunk_id": "…", "snippet": "…" } ] } }
```
No relevant context → `grounded: false`, no invented answer (BR-AI02).

## 10. Admin — `/admin` (role A only)

| Method | Path | Purpose | FR |
|---|---|---|---|
| GET | `/admin/dashboard` | counts: pending verifications, pending notes, users | FR-47 |
| GET | `/admin/verifications` | pending ID verifications | G01 |
| POST | `/admin/verifications/:id/approve` | → `verified`; notify | G01 |
| POST | `/admin/verifications/:id/reject` | `{reason}` → `rejected`; notify | G01 |
| GET | `/admin/resources/pending` | queue | FR-51 |
| GET | `/admin/resources/:id/file` | streams PDF from GridFS to preview pending file | FR-51 |
| POST | `/admin/resources/:id/approve` | → `approved`; triggers background indexing; notifies uploader | FR-51, 14 |
| POST | `/admin/resources/:id/reject` | `{reason}` required; notifies uploader | FR-51, 14 |
| POST | `/admin/resources/:id/reindex` | re-runs RAG indexing for one approved note | |
| POST | `/admin/resources/reindex-all` | re-runs RAG indexing for all unindexed/failed approved notes | |
| GET | `/admin/users` | `?role=&account_status=&q=` | FR-48 |
| GET | `/admin/users/:id` | | FR-48 |
| PATCH | `/admin/users/:id/status` | `{account_status: active\|suspended\|blocked, reason}`; reason required unless `active` | FR-48 |

## 11. System

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/health` | Anon | uptime check (NFR-14) |

## 12. Per-endpoint checklist
1. Route + role guard (`04`) · 2. Validation schema · 3. Controller → service (`06`) · 4. Serializer (strip private fields) · 5. Notification side-effects · 6. Tests (happy + 403 + validation) · 7. Update this file.
