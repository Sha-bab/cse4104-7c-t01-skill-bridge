# 05 — Data Model (MVP: 22 collections)

> **Source:** ER Diagram (28 collections), trimmed. MongoDB Atlas via Mongoose.
> - Field names/types are **exactly from the ER** unless marked `[ADD]` (needs approval, see §4).
> - Enum values are proposed (ER uses `varchar`) unless noted.
> - Relations are ObjectId refs (not embedded), as in the ER.

**Removed from the ER (CUT):** `class_seminar`, `project`, `resource_interaction`, `feed_post`, `star`, `research_interest`, `report`, `moderation_action`.
**Added:** `note_chunk` (`NoteChunk`, collection `notechunks`). (Refresh token hashes are stored directly on `User.refresh_token_hash`.)

## 1. Conventions
- `_id: ObjectId` on every collection. `[ADD]` timestamps via Mongoose `timestamps: true` (`created_at`, `updated_at`).
- Collection names singular snake_case. Never return `password_hash`, `otp_hash`.

## 2. Collections

### 2.1 Identity and academic structure

**department** — `department_name` string · `department_code` string (unique)

**user**
| Field | Type | Notes |
|---|---|---|
| name | string | |
| email | string | unique; lowercased; domain per `ALLOWED_EMAIL_DOMAINS` |
| institutional_id | string | unique; student ID. Faculty: optional/employee ID |
| password_hash | string | bcrypt |
| role | string | `student`, `faculty`, `admin` |
| is_email_verified | boolean | `false` until OTP verified |
| verification_status | string | `pending`, `verified`, `rejected` (admin ID check) |
| account_status | string | `active`, `restricted`, `suspended`, `blocked`, `deleted` |
| restriction_reason | string | shown at login/requests when suspended or blocked (FR-06) |
| verification_reject_reason | string | shown on `/users/me` when `verification_status = rejected` |
| refresh_token_hash | string | SHA-256 hash of active refresh token (one session per user) |

**profile** (students)
`user_id` (unique) · `department_id` · `profile_picture` (URL) · `bio` · `semester` · `section`

**faculty_profile**
`user_id` (unique) · `department_id` · `expertise` · `achievements` · `[ADD]` `profile_picture`, `bio`

**verification**
| Field | Type | Notes |
|---|---|---|
| user_id | ObjectId → user | |
| verification_type | string | `email_otp`, `institutional_id` |
| otp_hash | string | email type only |
| status | string | `pending`, `approved`, `rejected`, `expired` |
| `[ADD]` expires_at, attempts | date, number | OTP expiry / attempt limit |
| `[ADD]` reviewed_by, reviewed_at, reject_reason | ObjectId, date, string | admin ID check |

**course** — `department_id` · `course_code` (unique per department) · `course_name` · `semester`

**course_faculty** (teacher of a course)
| Field | Type | Notes |
|---|---|---|
| course_id | ObjectId → course | |
| faculty_id | ObjectId → user | required, verified `faculty` user (DEC-25) |
| | | unique `{course_id, faculty_id}` |

### 2.2 Skills

**skill** — `skill_name` (unique) · `category`
**user_skill** — `user_id` · `skill_id` · `skill_type` (`offered`, `wanted`) · `proficiency_level` (`beginner`, `intermediate`, `advanced`)

### 2.3 Skill exchange

**skill_request**
| Field | Type | Notes |
|---|---|---|
| learner_id | ObjectId → user | |
| skill_id | ObjectId → skill | |
| recipient_id | ObjectId → user | **unused in MVP** (kept for direct requests later) |
| selected_mentor_id | ObjectId → user | set on selection |
| request_type | string | always `public` in MVP |
| status | string | `open`, `mentor_selected`, `completed`, `cancelled` |
| topic_description | string | topic/details |

**volunteer** — `request_id` · `volunteer_id` (unique with request_id) · `status` (`pending`, `selected`, `declined`, `withdrawn`)

**session**
| Field | Type | Notes |
|---|---|---|
| request_id | ObjectId → skill_request | |
| learner_id, mentor_id | ObjectId → user | |
| session_mode | string | `online`, `in_person` |
| scheduled_at | date | |
| meeting_link | string | pasted URL (`online`) or location (`in_person`) |
| status | string | `scheduled`, `completed`, `cancelled` |

**session_review** — `session_id` (unique, DEC-01) · `reviewer_id` (= session.learner_id) · `mentor_id` · `rating` int 1–5 · `review_text`

### 2.4 Resources

**resource**
| Field | Type | Notes |
|---|---|---|
| uploader_id | ObjectId → user | |
| course_id | ObjectId → course | gives department + semester |
| reviewed_by | ObjectId → user | admin who decided |
| title | string | |
| file_url | string | `/api/v1/resources/:id/download` |
| storage_key | string | GridFS file ObjectId |
| resource_type | string | `pdf` (PDF only in MVP) |
| approval_status | string | **`pending`, `approved`, `rejected`** (fixed by SRS) |
| rejection_reason | string | required when rejected |
| reviewed_at | date | |
| description | string | |
| faculty_id, section | ObjectId, string | verified faculty teacher + section (DEC-09), optional |
| mime_type, file_size, original_name | string, number, string | PDF metadata |
| index_status, index_error | string, string | `not_indexed`, `pending`, `indexed`, `failed` |

**resource_review** — `resource_id` · `reviewer_id` · `star_value` int 1–5 · `review_text` · unique `{resource_id, reviewer_id}`

### 2.5 AI

**ai_interaction** (a thread)
| Field | Type | Notes |
|---|---|---|
| user_id | ObjectId → user | owner; only they can read |
| resource_id | ObjectId → resource | approved-note source |
| interaction_type | string | `qa`, `summary`, `quiz` (more later via registry) |
| source_type | string | `approved_note`, `private_upload` |
| private_file_url | string | private storage |

**ai_output** — `interaction_id` · `prompt` · `generated_response` (JSON string/text per `10`) · `output_type` · `[ADD]` `source_refs: [{chunk_id, resource_id, page, snippet}]`

**`note_chunk`** (collection `notechunks`, required by Atlas Vector Search)
| Field | Type | Notes |
|---|---|---|
| visibility | string | `public_approved` or `private` |
| resource_id | ObjectId | public approved notes |
| interaction_id | ObjectId | private uploads |
| owner_id | ObjectId → user | **mandatory filter for private** |
| source_title | string | |
| chunk_index | int | |
| content | string | |
| embedding | number[] | dimension = `EMBEDDING_DIM` (`768`) |

### 2.6 Communication and notifications

**conversation** — `participants` ObjectId[] (2) · `conversation_type` (`skill_exchange`) · `last_message_at` (one per pair of students)
**message** — `conversation_id` · `sender_id` (must be participant) · `message_text` · `created_at`

**notification**
| Field | Type | Notes |
|---|---|---|
| recipient_id, sender_id | ObjectId → user | sender optional (system) |
| related_id | ObjectId | |
| related_type | string | `resource`, `skill_request`, `session`, `message`, `verification`, `account` |
| notification_type | string | `resource_approved`, `resource_rejected`, `verification_approved`, `verification_rejected`, `volunteer_added`, `mentor_selected`, `session_update`, `message`, `account_status` |
| is_read | boolean | default false |

### 2.7 Auth support
Refresh token hashes are stored directly on `User.refresh_token_hash` (one active session per user).

## 3. Relationships

```
department 1─* profile / faculty_profile / course
user 1─1 profile (student) | 1─1 faculty_profile (faculty)
user 1─* verification, user_skill, resource, notification, ai_interaction
course 1─* resource ; course 1─* course_faculty
skill 1─* user_skill, skill_request
skill_request 1─* volunteer ; skill_request 1─* session
session 1─1 session_review
resource 1─* resource_review, note_chunk
ai_interaction 1─* ai_output
conversation 1─* message
```

## 4. Proposed additions — approval checklist (implemented)
- [x] `user.restriction_reason` / `verification_reject_reason` / `refresh_token_hash` / `is_email_verified`
- [x] `verification.expires_at/attempts`
- [x] `course_faculty` links verified `faculty` users (`{course_id, faculty_id}`) — DEC-25
- [x] `resource.rejection_reason/reviewed_at/description/faculty_id/section/storage_key/original_name/mime_type/file_size/index_status/index_error`
- [x] `note_chunk` (`notechunks`) collection
- [x] `skill_request.topic_description`
- [x] `session.meeting_link` (online URL or in-person location)
- [x] `ai_output.citations`
- [x] timestamps on all collections
- [x] `faculty_profile.profile_picture/bio`

## 5. Validation rules
- `email` lowercased/trimmed; `institutional_id` trimmed.
- `star_value` / `rating`: integer 1–5.
- `session_review.reviewer_id` = session `learner_id`; session must be `completed`.
- `message.sender_id` ∈ `conversation.participants`.
- `resource.approval_status` transitions only per `06-business-rules.md` §8.1.
- A user cannot review own resource; cannot volunteer on own request.

## 6. Indexes
| Collection | Index |
|---|---|
| user | `email` unique; `institutional_id` unique (sparse for faculty); `role` |
| profile / faculty_profile | `user_id` unique |
| verification | `{user_id, verification_type}`; `{status, verification_type}` |
| course | `{department_id, course_code}` unique; `semester` |
| course_faculty | `{course_id, faculty_id}` unique |
| resource | `{approval_status, course_id}`; `uploader_id`; text index on `title`/`description` |
| resource_review | `{resource_id, reviewer_id}` unique |
| user_skill | `{user_id, skill_type}`; `skill_id` |
| skill_request | `{request_type, status}`; `learner_id` |
| volunteer | `{request_id, volunteer_id}` unique |
| session | `learner_id`; `mentor_id`; `{status, scheduled_at}` |
| session_review | `session_id` unique; `mentor_id` |
| conversation | `participants` |
| message | `{conversation_id, created_at}` |
| notification | `{recipient_id, is_read, created_at}` |
| note_chunk (`notechunks`) | Atlas Vector index (`note_chunks_vector_index`) on `embedding` (`768` dims) with filter fields `visibility`, `owner_id`, `resource_id`, `interaction_id`; normal index `resource_id` |
