# 07 — API Specification

> **Derived** from FR/UC/ER. The sources contain no API design, so everything here is a *proposed contract* built to satisfy the FRs. Change this file first, then code.
> Base URL: `/api/v1` · Transport: HTTPS REST + WebSocket (diagram: "HTTPS, REST, WebSocket").
> Role abbreviations: **S** student · **F** faculty · **M** moderator · **A** admin · **Any** any authenticated · **Anon** public.

## 1. Conventions

**Auth.** `Authorization: Bearer <access_token>` (JWT). Refresh token in `httpOnly`, `Secure`, `SameSite` cookie (rotated on use). Admin panel uses `/auth/admin/login` and issues admin-scoped tokens with idle expiry (NFR-08).

**Success envelope**
```json
{ "success": true, "data": { }, "meta": { "page": 1, "limit": 20, "total": 134 } }
```
**Error envelope**
```json
{ "success": false, "error": { "code": "ACCOUNT_BLOCKED", "message": "Your account is blocked.", "details": { "reason": "..." } } }
```
**Status codes:** 200, 201, 204, 400 (validation), 401 (unauthenticated), 403 (forbidden / blocked), 404, 409 (conflict/duplicate), 413/415 (upload), 422 (state transition invalid), 429 (rate limit), 500/502 (upstream AI/email failure).

**Pagination:** `?page=1&limit=20` (max 100). **Sort:** `?sort=-created_at`. **Search:** `?q=`.
**Field naming:** snake_case (see `00` §4.3). **IDs:** Mongo ObjectId strings. **Dates:** ISO-8601 UTC.
**Validation:** every body/query validated (library suggestion: Zod; not in sources).
**Rate limits (proposed):** auth/OTP strict; AI endpoints per-user; others default.

**Common error codes:** `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `ACCOUNT_BLOCKED`, `ACCOUNT_SUSPENDED`, `NOT_VERIFIED`, `NOT_FOUND`, `INVALID_STATE`, `DUPLICATE`, `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `AI_UNAVAILABLE`, `AI_NO_CONTEXT`, `RATE_LIMITED`.

---

## 2. Auth — `/auth`

| Method | Path | Role | Purpose | FR/UC |
|---|---|---|---|---|
| POST | `/auth/register/student` | Anon | name, email, institutional_id, password, department_id, semester, section → creates account, sends OTP | FR-01, UC-01 |
| POST | `/auth/register/faculty` | Anon | email, name, password, department_id, expertise, achievements | FR-02, UC-02 |
| POST | `/auth/verify-email` | Anon | email + otp → `email_verified`; ID check left `pending` | FG02 |
| POST | `/auth/resend-otp` | Anon | rate-limited | FG02 |
| POST | `/auth/login` | Anon | `identifier` (email or student ID) + password. 403 `ACCOUNT_BLOCKED/SUSPENDED` with `details.reason` | FR-03/04/06 |
| POST | `/auth/admin/login` | Anon | admin/moderator login | FR-05/46 |
| POST | `/auth/refresh` | cookie | new access token | |
| POST | `/auth/logout` | Any | revoke refresh token | |
| POST | `/auth/change-password` | Any | `current_password`, `new_password` | FR-07 |

## 3. Users, profile, skills — `/users`

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| GET | `/users/me` | Any | own account + profile (own email allowed) | FR-08 |
| PATCH | `/users/me` | S,F | name, bio, semester, section, (faculty) department/expertise/achievements | FR-09, 35 |
| PUT | `/users/me/avatar` | S,F | multipart image | FR-09 |
| GET | `/users/me/dashboard` | S,F | activity, notes, requests, stars, notifications summary | FR-08 |
| GET | `/users/me/skills` | S,F | offered + wanted | FR-10, G12 |
| PUT | `/users/me/skills` | S,F | replace set `[{skill_id, skill_type, proficiency_level}]` | FR-10, G12 |
| POST/PATCH/DELETE | `/users/me/projects[/:id]` | S | project links | FR-11 |
| DELETE | `/users/me` | Any | request account deletion | NFR-19 |
| GET | `/users/:id` | Any | **public** profile (no email/ID), skills, projects, reputation | NFR-18 |
| GET | `/users` | Any | search users `?q=&department_id=&skill_id=&role=` (public fields) | FR-60 |
| GET | `/skills` | Any | skill catalogue `?q=` | FR-60 |
| POST | `/skills` | Any | create skill if absent (who may create: **confirm**) | |

## 4. Academic structure — `/departments`, `/courses`

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| GET | `/departments` | Anon/Any | list (needed at registration) | |
| GET | `/courses` | Any | `?department_id=&semester=&q=` | FR-60 |
| GET | `/courses/:id` | Any | course + its faculty/tutors | |
| POST | `/admin/courses` | A | add course | FR-54 |
| PATCH | `/admin/courses/:id` | A | edit course | UC-16 |
| POST | `/admin/courses/:id/faculty` | A | associate faculty `faculty_id` | FR-55 |
| DELETE | `/admin/courses/:id/faculty/:faculty_id` | A | remove association | FR-55 |

## 5. Resources — `/resources`

| Method | Path | Role | Purpose | FR/BR |
|---|---|---|---|---|
| POST | `/resources` | S,F | `multipart/form-data`: file, title, description, resource_type, course_id, (teacher, section per DEC-09). Result `approval_status: pending` | FR-12/13/37, BR-R01 |
| GET | `/resources` | Any | **approved only**. Filters: `q, course_id, course_code, faculty_id, department_id, semester, section, resource_type, sort=rating|recent|downloads` | FR-60, G16 |
| GET | `/resources/mine` | S,F | own resources incl. pending/rejected + `rejection_reason` | FR-14 |
| GET | `/resources/:id` | Any | detail (approved; owner/admin can see non-approved). Records a `view` interaction | FR-61 |
| GET | `/resources/:id/download` | Any | signed URL / stream; records `download` | FR-16, 61 |
| GET | `/resources/:id/stats` | owner, A | views, downloads (split by students/faculty), stars | FR-15, 45 |
| GET | `/resources/:id/reviews` | Any | list reviews + average | FR-60 |
| POST | `/resources/:id/reviews` | S,F | `star_value`, `review_text` (DEC-01) | UC-07 |
| POST | `/stars` | S,F | `{target_type, target_id}` (not own; unique) | FR-18 |
| DELETE | `/stars` | S,F | remove own star | |

## 6. Feed — `/feed`, `/leaderboard`

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| GET | `/feed` | Any | posts `?post_type=&q=` (ranking = STRETCH, FG17) | FR-17 |
| POST | `/feed/posts` | S,F,A | content, post_type, attachments | FR-17/38/52 |
| GET | `/feed/posts/:id` | Any | | |
| DELETE | `/feed/posts/:id` | owner, A | | |
| GET/POST | `/feed/posts/:id/comments` | Any | comments | FG03 |
| GET | `/users/me/stars` | S,F | total stars received | FR-19 |
| GET | `/leaderboard` | S,F,A | ranked by total stars (DEC-12) | FR-20, 40 |

## 7. Skill exchange — `/skill-requests`, `/sessions`

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| POST | `/skill-requests` | S | `{skill_id, description, request_type: direct|public, recipient_id?}`; public also creates feed post | FR-21/22 |
| GET | `/skill-requests` | Any | open **public** requests `?skill_id=&q=` | FR-22 |
| GET | `/skill-requests/mine` | S | sent requests | |
| GET | `/skill-requests/incoming` | S | direct requests to me | FR-23 |
| GET | `/skill-requests/:id` | participants | detail | |
| POST | `/skill-requests/:id/accept` | recipient | direct only | FR-23 |
| POST | `/skill-requests/:id/decline` | recipient | direct only | FR-23 |
| POST | `/skill-requests/:id/volunteer` | S | public only; not own; once | FG09 |
| DELETE | `/skill-requests/:id/volunteer` | volunteer | withdraw | |
| GET | `/skill-requests/:id/volunteers` | learner | list with public profiles | UC-09 |
| POST | `/skill-requests/:id/select-mentor` | learner | `{volunteer_id}` | FG10 |
| POST | `/skill-requests/:id/cancel` | learner | | |
| POST | `/sessions` | learner/mentor | propose: `{request_id, session_mode, scheduled_at, location?, meeting_link?}` | FR-24 |
| GET | `/sessions` | participants | `?status=` | |
| GET | `/sessions/:id` | participants | | |
| PATCH | `/sessions/:id` | participants | reschedule while not completed | FR-24 |
| POST | `/sessions/:id/confirm` | other party | | |
| POST | `/sessions/:id/meet-link` | participant | generate Google Meet link (DEC-06) | FG11 |
| POST | `/sessions/:id/complete` | per DEC-23 | | FR-26 |
| POST | `/sessions/:id/cancel` | participants | | |
| POST | `/sessions/:id/review` | learner | `{rating, review_text}` — completed only (DEC-01) | FR-26 |

## 8. Chat — `/conversations` + WebSocket

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/conversations` | Any | my conversations |
| POST | `/conversations` | Any | `{participant_id}` get-or-create direct conversation |
| GET | `/conversations/:id/messages` | participant | paginated history |
| POST | `/conversations/:id/messages` | participant | REST fallback send |

**WebSocket** (library: DEC-14; auth via access token on connect)
| Direction | Event | Payload |
|---|---|---|
| client → server | `message:send` | `{conversation_id, message_text}` |
| server → client | `message:new` | message object |
| server → client | `notification:new` | notification object |
| client → server | `conversation:join` | `{conversation_id}` (server verifies participation) |

Delivery target ≤ 2 s (NFR-04).

## 9. Notifications — `/notifications`

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/notifications` | Any | `?is_read=` paginated |
| PATCH | `/notifications/:id/read` | Any | |
| POST | `/notifications/read-all` | Any | |

## 10. AI — `/ai`

Unified design (new AI tools = new `interaction_type`, NFR-17). Details in `09`.

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| POST | `/ai/private-notes` | S,F | multipart upload of private note → creates `ai_interaction` (`source_type: private_upload`), indexes private chunks | FR-27 |
| POST | `/ai/interactions` | S,F | `{interaction_type, source_type, resource_id? | interaction_id?, options{}}` for `summary, quiz, flashcards, viva, exam_topics, note_check, shorten, expand` | FR-28–32 |
| POST | `/ai/ask` | S,F | `{question, source_type, resource_id? , interaction_id?, course_id?}` → grounded answer + citations | FR-27, G13 |
| GET | `/ai/interactions` | S,F | own history | |
| GET | `/ai/interactions/:id` | owner | thread with outputs | |
| DELETE | `/ai/interactions/:id` | owner | delete thread + private chunks/files | NFR-20 |

**Q&A response**
```json
{ "success": true, "data": { "answer": "...", "citations": [ { "resource_id": "…", "title": "…", "page": 3, "chunk_id": "…", "snippet": "…" } ], "grounded": true } }
```
If no relevant context: `grounded: false`, no invented answer (BR-AI02).

## 11. Reports and moderation — `/reports`, `/admin`

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| POST | `/reports` | Any | multipart: `target_type, target_id, reason, screenshot` | FR-33 |
| GET | `/admin/dashboard` | A,M | pending approvals, open reports, stats summary | FR-47 |
| GET | `/admin/verifications` | A | pending ID verifications | FG01 |
| POST | `/admin/verifications/:id/approve` | A | | FG01 |
| POST | `/admin/verifications/:id/reject` | A | `reason` | FG01 |
| GET | `/admin/resources/pending` | A,M | queue | FR-51 |
| POST | `/admin/resources/:id/approve` | A,M | triggers RAG indexing, notifies uploader | FR-51, 14 |
| POST | `/admin/resources/:id/reject` | A,M | `{reason}` required | FR-51, 14 |
| GET | `/admin/reports` | A,M | `?status=` | FR-53 |
| GET | `/admin/reports/:id` | A,M | with evidence (signed URL) | FR-53 |
| POST | `/admin/reports/:id/action` | A (warn/restrict/block), A,M (dismiss) | `{action_type: warn|restrict|block|dismiss, reason}` | FR-50, 53 |
| GET | `/admin/users` | A | `?role=&account_status=&q=` | FR-48 |
| GET | `/admin/users/:id` | A | | FR-48 |
| PATCH | `/admin/users/:id/status` | A | `{account_status, reason}` (suspend/remove/reinstate) | FR-48 |
| GET | `/admin/users/restricted` | A | with reasons | FR-49 |
| POST | `/admin/faculty` | A | add faculty/tutor record | FR-55 |
| GET | `/admin/stats` | A | users, uploads, downloads, active sessions, reports | FR-56 |
| GET | `/admin/skill-history` | A | requests/sessions | FR-57 |
| GET | `/admin/reviews` | A | resource + session reviews | FR-57 |

## 12. Faculty — `/faculty` *(PLANNED)*

| Method | Path | Role | Purpose | FR |
|---|---|---|---|---|
| POST/GET/PATCH/DELETE | `/faculty/classes[/:id]` | F | classes/seminars (`class_seminar`) | FR-36 |
| GET | `/classes` | Any | list upcoming | FR-36 |
| POST | `/feed/posts` (`post_type: research_request`) | F | research assistance post | FR-42 |
| GET | `/faculty/students/search` | F | `?department_id=&skill_id=&semester=&q=` | FR-41 |
| POST | `/feed/posts/:id/interest` | S | creates `research_interest`; response includes faculty email (BR-P02, DEC-24) | FR-34, 43 |
| GET | `/faculty/research-interests` | F | interested students (email per DEC-24) | FR-44 |

## 13. System

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/health` | Anon | uptime check (NFR-14) |

## 14. Backend implementation checklist per endpoint
1. Route + role guard (from `04`) · 2. Validation schema · 3. Controller → service (rules from `01`) · 4. Serializer (strip private fields) · 5. Notification side-effects (FR-59) · 6. Test (happy + 403 + validation) · 7. Update this file.
