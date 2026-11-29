# 06 — Data Model

> **Source:** ER Diagram (28 collections). Database: MongoDB Atlas via Mongoose. This file **replaces a separate `schema.md`**.
> - Field names/types below are **exactly from the ER**.
> - `[ADD]` marks a **proposed addition** needed by an SRS/Proposal requirement but missing from the ER. **Needs your approval before use** (see §4).
> - Enum values are **proposed** (ER types them as `varchar`) unless noted.
> - ER relationships are inferred from `*_id` fields (cardinality labels in the PDF are not machine-readable). `ObjectId` refs, not embedded documents, as in the ER.

## 1. Conventions
- `_id: ObjectId` on every collection. Timestamps `[ADD]` on all collections via Mongoose `timestamps: true` (`created_at`, `updated_at` — snake_case mapping).
- Collection name = singular snake_case as listed. Never return `password_hash`, `otp_hash`.
- Delete behaviour: soft-delete vs hard delete for users is DEC-21.

## 2. Collections

### 2.1 Identity and academic structure

**department**
| Field | Type | Notes |
|---|---|---|
| department_name | string | |
| department_code | string | unique |

**user**
| Field | Type | Notes |
|---|---|---|
| name | string | |
| email | string | unique; university email (DEC-08) |
| institutional_id | string | unique; student ID (faculty: DEC-07) |
| password_hash | string | bcrypt |
| role | string | `student`, `faculty`, `admin`, `moderator`(DEC-04) |
| verification_status | string | `unverified`, `email_verified`, `verified`, `rejected` |
| account_status | string | `active`, `restricted`, `suspended`, `blocked`, `removed` |

**profile** (students; one per user)
| Field | Type | Notes |
|---|---|---|
| user_id | ObjectId → user | unique |
| department_id | ObjectId → department | |
| profile_picture | string | URL |
| bio | string | the "About" section |
| semester | string | current semester |
| section | string | |
| `[ADD]` session | string | academic session/batch (Proposal 4A) |
| `[ADD]` reputation_score | number | DEC-11 |
| `[ADD]` badges | string[] | DEC-11 |

**faculty_profile** (one per faculty user)
| Field | Type | Notes |
|---|---|---|
| user_id | ObjectId → user | unique |
| department_id | ObjectId → department | |
| expertise | string | |
| achievements | string | |
| `[ADD]` profile_picture, bio | string | FR-09/FR-35 imply faculty may have these |

**verification**
| Field | Type | Notes |
|---|---|---|
| user_id | ObjectId → user | |
| verification_type | string | `email_otp`, `institutional_id` |
| otp_hash | string | hashed code (email type) |
| status | string | `pending`, `approved`, `rejected`, `expired` |
| `[ADD]` expires_at, attempts | date, number | OTP expiry/limit |
| `[ADD]` reviewed_by, reviewed_at, reject_reason | ObjectId, date, string | admin ID check (FR-G01) |

**course**
| Field | Type | Notes |
|---|---|---|
| department_id | ObjectId → department | |
| course_code | string | unique per department |
| course_name | string | |
| semester | string | |

**course_faculty** (course ↔ faculty/tutor)
| Field | Type | Notes |
|---|---|---|
| course_id | ObjectId → course | |
| faculty_id | ObjectId → user (role faculty) | unique pair with course_id |

**class_seminar** *(PLANNED, FR-36)*
| Field | Type | Notes |
|---|---|---|
| faculty_id | ObjectId → user | |
| title | string | |
| event_type | string | `class`, `seminar` |
| scheduled_at | date | |
| meeting_link | string | |

### 2.2 Skills and projects

**skill**
| Field | Type | Notes |
|---|---|---|
| skill_name | string | unique |
| category | string | |

**user_skill**
| Field | Type | Notes |
|---|---|---|
| user_id | ObjectId → user | |
| skill_id | ObjectId → skill | |
| skill_type | string | `offered`, `wanted` |
| proficiency_level | string | `beginner`, `intermediate`, `advanced` |

**project**
| Field | Type | Notes |
|---|---|---|
| user_id | ObjectId → user | |
| project_title | string | |
| project_link | string | |

### 2.3 Skill exchange

**skill_request**
| Field | Type | Notes |
|---|---|---|
| learner_id | ObjectId → user | |
| skill_id | ObjectId → skill | |
| recipient_id | ObjectId → user | set only for `direct` (0..1) |
| selected_mentor_id | ObjectId → user | set when mentor chosen (0..1) |
| request_type | string | `direct`, `public` |
| status | string | see `01` §8.4 |
| `[ADD]` description | string | "topic/description" (SRS entity); ER has only `skill_id` |
| `[ADD]` feed_post_id | ObjectId → feed_post | link for public requests (optional) |

**volunteer**
| Field | Type | Notes |
|---|---|---|
| request_id | ObjectId → skill_request | |
| volunteer_id | ObjectId → user | unique with request_id |
| status | string | `pending`, `selected`, `not_selected`, `withdrawn` |

**session**
| Field | Type | Notes |
|---|---|---|
| request_id | ObjectId → skill_request | |
| learner_id | ObjectId → user | |
| mentor_id | ObjectId → user | |
| session_mode | string | `online`, `in_person` |
| scheduled_at | date | |
| meeting_link | string | online |
| status | string | `proposed`, `confirmed`, `completed`, `cancelled` |
| `[ADD]` location | string | in-person (FR-24 says "location/meeting link") |
| `[ADD]` proposed_by | ObjectId → user | |

**session_review**
| Field | Type | Notes |
|---|---|---|
| session_id | ObjectId → session | duplicate policy DEC-01 |
| reviewer_id | ObjectId → user | must equal session.learner_id |
| mentor_id | ObjectId → user | |
| rating | int | 1–5 (range proposed) |
| review_text | string | |

### 2.4 Resources

**resource**
| Field | Type | Notes |
|---|---|---|
| uploader_id | ObjectId → user | |
| course_id | ObjectId → course | |
| reviewed_by | ObjectId → user | admin/moderator who decided |
| title | string | |
| file_url | string | storage URL/key |
| resource_type | string | `note`, `video` (+ others per DEC-05) |
| approval_status | string | **`pending`, `approved`, `rejected`** (fixed by SRS) |
| `[ADD]` rejection_reason | string | FR-14 requires showing it |
| `[ADD]` reviewed_at | date | auditable outcome |
| `[ADD]` description | string | |
| `[ADD]` course_faculty_id (teacher), section | ObjectId, string | DEC-09; Proposal requires organise by teacher + section |
| `[ADD]` file_meta | `{mime, size, original_name}` | NFR-09 |
| `[ADD]` index_status | string | `not_indexed`, `indexing`, `indexed`, `failed` (RAG, DEC-05/10) |

**resource_review**
| Field | Type | Notes |
|---|---|---|
| resource_id | ObjectId → resource | |
| reviewer_id | ObjectId → user | |
| star_value | int | 1–5 |
| review_text | string | |

**resource_interaction**
| Field | Type | Notes |
|---|---|---|
| resource_id | ObjectId → resource | |
| user_id | ObjectId → user | |
| interaction_type | string | `view`, `download` |

### 2.5 AI

**ai_interaction** (a thread/session with the assistant)
| Field | Type | Notes |
|---|---|---|
| user_id | ObjectId → user | owner; only they can read it |
| resource_id | ObjectId → resource | set when source is an approved note |
| interaction_type | string | `qa`, `summary`, `quiz`, `flashcards`, `viva`, `exam_topics`, `note_check`, `shorten`, `expand` |
| source_type | string | `approved_note`, `private_upload` |
| private_file_url | string | set when `private_upload` (private storage) |

**ai_output** (each prompt/response in a thread)
| Field | Type | Notes |
|---|---|---|
| interaction_id | ObjectId → ai_interaction | |
| prompt | string | |
| generated_response | string | JSON string or text per `09` schemas |
| output_type | string | same set as interaction_type |
| `[ADD]` source_refs | `[{chunk_id, resource_id, page, snippet}]` | citations (SRS: "source references") |

**`[ADD]` resource_chunk** — *new collection, required by Atlas Vector Search (Proposal §5)*
| Field | Type | Notes |
|---|---|---|
| scope | string | `public` (approved resource) or `private` |
| resource_id | ObjectId → resource | for public |
| interaction_id | ObjectId → ai_interaction | for private uploads |
| owner_id | ObjectId → user | uploader; **mandatory filter for private** (NFR-20) |
| course_id | ObjectId → course | filter |
| chunk_index, page | int | |
| text | string | |
| embedding | number[] | vector (dimension per chosen model, DEC-15) |

### 2.6 Feed, stars, research

**feed_post**
| Field | Type | Notes |
|---|---|---|
| author_id | ObjectId → user | |
| content | string | |
| post_type | string | `general`, `resource`, `skill_request`, `research_request`, `collaboration` |
| visibility | string | `public` (others: undefined; keep `public` until specified) |
| `[ADD]` attachments | `[{url, type}]` | SRS entity lists attachments |
| `[ADD]` topic / title | string | research request |

**star**
| Field | Type | Notes |
|---|---|---|
| giver_id | ObjectId → user | |
| target_id | ObjectId | |
| target_type | string | `resource`, `feed_post` |
| | | unique(giver_id, target_id, target_type); giver ≠ owner (BR-F02); see DEC-02 |

**research_interest** *(PLANNED)*
| Field | Type | Notes |
|---|---|---|
| post_id | ObjectId → feed_post | |
| student_id | ObjectId → user | |
| faculty_id | ObjectId → user | |
| proposal_text | string | |
| status | string | `submitted`, `reviewed` |

**`[ADD]` comment** *(FR-G03)*: `post_id|resource_id`, `target_type`, `author_id`, `content`.

### 2.7 Communication and notifications

**conversation**
| Field | Type | Notes |
|---|---|---|
| participants | ObjectId[] → user | |
| conversation_type | string | `direct`, `session` (proposed) |

**message**
| Field | Type | Notes |
|---|---|---|
| conversation_id | ObjectId → conversation | |
| sender_id | ObjectId → user | must be a participant |
| message_text | string | |
| created_at | date | |

**notification**
| Field | Type | Notes |
|---|---|---|
| recipient_id | ObjectId → user | |
| sender_id | ObjectId → user | optional (system) |
| related_id | ObjectId | |
| related_type | string | `resource`, `skill_request`, `session`, `report`, `post`, `message`, `research_interest`, `moderation_action` |
| notification_type | string | `resource_approved`, `resource_rejected`, `request_received`, `volunteer_added`, `mentor_selected`, `session_update`, `session_reminder`, `research_interest`, `warning`, `message` |
| is_read | boolean | default false |

### 2.8 Moderation

**report**
| Field | Type | Notes |
|---|---|---|
| reporter_id | ObjectId → user | |
| target_id | ObjectId | |
| target_type | string | `resource`, `feed_post`, `user` |
| reason | string | |
| evidence_url | string | screenshot, private storage (NFR-10) |
| status | string | `open`, `resolved`, `dismissed` |

**moderation_action**
| Field | Type | Notes |
|---|---|---|
| report_id | ObjectId → report | |
| admin_id | ObjectId → user | |
| target_user_id | ObjectId → user | |
| action_type | string | `warn`, `restrict`, `block`, `dismiss` |
| reason | string | shown at login for blocked/suspended (FR-06) |

**`[ADD]` refresh_token** *(JWT refresh, Proposal §5)*: `user_id`, `token_hash`, `expires_at`, `revoked`, `user_agent`.

## 3. Relationship summary (inferred from FKs)

```
department 1─* profile / faculty_profile / course
user 1─1 profile (student) | 1─1 faculty_profile (faculty)
user 1─* verification, user_skill, project, resource, feed_post, notification, ai_interaction
course 1─* resource ; course *─* faculty via course_faculty
skill 1─* user_skill, skill_request
skill_request 1─* volunteer ; skill_request 1─* session
session 1─* session_review (policy: DEC-01)
resource 1─* resource_review, resource_interaction, resource_chunk
ai_interaction 1─* ai_output
feed_post 1─* research_interest ; star → resource|feed_post
conversation 1─* message
report 1─* moderation_action
```

## 4. Proposed additions — approval checklist
Tick or strike each before the agent uses it.

- [ ] `resource.rejection_reason`, `reviewed_at`, `description`, `section`, `course_faculty_id`, `file_meta`, `index_status`
- [ ] `resource_chunk` collection
- [ ] `verification.expires_at/attempts/reviewed_by/reviewed_at/reject_reason`
- [ ] `skill_request.description`, `feed_post_id`
- [ ] `session.location`, `proposed_by`
- [ ] `ai_output.source_refs`
- [ ] `feed_post.attachments`, `title`
- [ ] `profile.session`, `reputation_score`, `badges` (DEC-11)
- [ ] `comment` collection (FR-G03)
- [ ] `refresh_token` collection
- [ ] timestamps on all collections

## 5. Validation rules (Mongoose + request validation)
- Required fields per `01` rules; `email` lowercased and trimmed; `institutional_id` trimmed.
- `rating`/`star_value`: integer 1–5.
- `session_review.reviewer_id` = session `learner_id`; session must be `completed`.
- `message.sender_id` ∈ `conversation.participants`.
- `resource.approval_status` transitions only per `01` §8.1.

## 6. Recommended indexes
| Collection | Index |
|---|---|
| user | `email` unique; `institutional_id` unique; `role` |
| profile / faculty_profile | `user_id` unique; `department_id` |
| course | `{department_id, course_code}` unique; `semester` |
| course_faculty | `{course_id, faculty_id}` unique |
| resource | `{approval_status, course_id}`; `uploader_id`; text index on `title`/`description` |
| resource_review | `resource_id`; DEC-01 may add unique `{resource_id, reviewer_id}` |
| resource_interaction | `{resource_id, interaction_type}`; `{user_id, resource_id}` |
| user_skill | `{user_id, skill_type}`; `skill_id` |
| skill_request | `{request_type, status}`; `learner_id`; `recipient_id` |
| volunteer | `{request_id, volunteer_id}` unique |
| session | `learner_id`; `mentor_id`; `{status, scheduled_at}` |
| star | `{giver_id, target_id, target_type}` unique; `{target_type, target_id}` |
| conversation | `participants` |
| message | `{conversation_id, created_at}` |
| notification | `{recipient_id, is_read, created_at}` |
| report | `{status, created_at}` |
| resource_chunk | Atlas Vector index on `embedding` with filter fields `scope`, `owner_id`, `course_id`, `resource_id`; plus normal index `resource_id` |
