# SkillBridge Frontend Handoff

> Generated from the actual `server/` and `client/` codebase. No secrets or `.env` values are included.

---

## 1. API Routes

All routes are mounted under `/api/v1` in `server/src/app.ts`.

### Response Wrapper Convention
- **Success (`200`)**: `{ "success": true, "data": <payload> }` (with optional `"meta": { "page": 1, "limit": 20, "total": 42 }` on paginated endpoints)
- **Created (`201`)**: `{ "success": true, "data": <payload> }`
- **Binary streams**: `GET /api/v1/users/:id/avatar`, `GET /api/v1/resources/:id/download`, and `GET /api/v1/admin/resources/:id/file` pipe binary streams directly instead of JSON.

### Health
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | — | `200`: `{ "success": true, "data": { "status": "ok" } }` |

### Auth (`/api/v1/auth`)
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register/student` | Public (`registerLimiter`) | Body: `{ name, email, institutional_id, password (8-72), department_id, semester, section? }` | `201`: `{ "success": true, "data": { "email": "s@uni.edu", "message": "Check your email for the verification code." } }` |
| `POST` | `/api/v1/auth/register/faculty` | Public (`registerLimiter`) | Body: `{ name, email, institutional_id?, password (8-72), department_id, expertise?, achievements? }` | `201`: `{ "success": true, "data": { "email": "f@uni.edu", "message": "Check your email for the verification code." } }` |
| `POST` | `/api/v1/auth/verify-email` | Public (`otpLimiter`) | Body: `{ email, otp (6 digits) }` | `200`: `{ "success": true, "data": { "message": "Email verified. Your institutional ID is pending admin approval." } }` |
| `POST` | `/api/v1/auth/resend-otp` | Public (`otpLimiter`) | Body: `{ email }` | `200`: `{ "success": true, "data": { "message": "If the account exists, a new code was sent." } }` |
| `POST` | `/api/v1/auth/login` | Public (`loginLimiter`; `student` & `faculty` only) | Body: `{ identifier (email or institutional_id), password }` | `200`: `{ "success": true, "data": { "access_token": "...", "user": { "id": "...", "name": "...", "email": "...", "role": "student", "is_email_verified": true, "verification_status": "verified", "account_status": "active" } } }` |
| `POST` | `/api/v1/auth/admin/login` | Public (`loginLimiter`; `admin` only) | Body: `{ identifier (email or institutional_id), password }` | `200`: `{ "success": true, "data": { "access_token": "...", "user": { "id": "...", "name": "...", "email": "...", "role": "admin", "is_email_verified": true, "verification_status": "verified", "account_status": "active" } } }` |
| `POST` | `/api/v1/auth/refresh` | Public (reads `refresh_token` cookie) | — | `200`: `{ "success": true, "data": { "access_token": "...", "user": { ... } } }` |
| `POST` | `/api/v1/auth/logout` | Public (reads `refresh_token` cookie) | — | `200`: `{ "success": true, "data": { "message": "Logged out." } }` |
| `POST` | `/api/v1/auth/change-password` | Authenticated (unverified allowed) | Body: `{ current_password, new_password (8-72) }` | `200`: `{ "success": true, "data": { "access_token": "...", "user": { ... } } }` |

### Users (`/api/v1/users`)
Router requires `authenticate, requireRole('student', 'faculty')`.
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users/me` | `student`, `faculty` (unverified allowed) | — | `200`: `{ "success": true, "data": { "user": { "id": "...", "name": "...", "email": "...", "role": "student", "is_email_verified": true, "verification_status": "verified", "account_status": "active", "institutional_id": "..." }, "profile": { "department_id": { "department_name": "...", "department_code": "CSE" }, ... } } }` |
| `PATCH` | `/api/v1/users/me` | `student`, `faculty` (unverified allowed) | Student: `{ name?, bio?, semester?, section? }`<br>Faculty: `{ name?, department_id?, expertise?, achievements? }` | `200`: Same as `GET /api/v1/users/me` |
| `PUT` | `/api/v1/users/me/avatar` | `student`, `faculty` (`requireVerified`) | Multipart form-data field `file` (PNG/JPEG, max 5 MB) | `200`: `{ "success": true, "data": { "profile_picture": "/api/v1/users/<id>/avatar?v=<key>" } }` |
| `GET` | `/api/v1/users/me/dashboard` | `student`, `faculty` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "resources": { "total": 3, "approved": 2, "pending": 1, "rejected": 0, "recent": [...] }, "notifications": { "unread_count": 2, "recent": [...] }, "skill_requests": { "open": 1, "mentor_selected": 0, "completed": 1, "recent": [...] }, "upcoming_sessions": [...] } }` *(student-only fields omitted for faculty)* |
| `GET` | `/api/v1/users/:id/avatar` | `student`, `faculty` (`requireVerified`) | — | `200`: Binary image stream (`Cache-Control: private, max-age=3600`) |
| `GET` | `/api/v1/users/:id` | `student`, `faculty` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "id": "...", "name": "...", "role": "student", "department": { ... }, "profile_picture": "...", "bio": "...", "semester": "...", "section": "...", "expertise": "...", "achievements": "...", "skills": [{ "skill_id": "...", "skill_name": "React", "category": "...", "skill_type": "offered", "proficiency_level": "intermediate" }], "mentor_rating": { "average": 4.8, "count": 5 } } }` |

### Departments & Courses (`/api/v1/departments`, `/api/v1/courses`, `/api/v1/admin/courses`)
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/departments` | Public | — | `200`: `{ "success": true, "data": [{ "_id": "...", "department_code": "CSE", "department_name": "..." }] }` |
| `GET` | `/api/v1/courses` | `student`, `faculty` (`requireVerified`) | Query: `{ department_id?, semester?, q?, page?, limit? }` | `200`: `{ "success": true, "data": [{ "_id": "...", "course_code": "CSE4104", "course_name": "...", "department_id": { ... } }], "meta": { "page": 1, "limit": 20, "total": 3 } }` |
| `GET` | `/api/v1/courses/:id` | `student`, `faculty` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "course": { ... }, "teachers": [{ "id": "...", "name": "..." }] } }` |
| `POST` | `/api/v1/admin/courses` | `admin` | Body: `{ department_id, course_code, course_name, semester? }` | `201`: `{ "success": true, "data": { "_id": "...", "course_code": "CSE4104", ... } }` |
| `PATCH` | `/api/v1/admin/courses/:id` | `admin` | Body: `{ department_id?, course_code?, course_name?, semester? }` | `200`: `{ "success": true, "data": { ... } }` |
| `POST` | `/api/v1/admin/courses/:id/teachers` | `admin` | Body: `{ faculty_id }` | `201`: `{ "success": true, "data": { "course_id": "...", "faculty_id": "..." } }` |
| `DELETE` | `/api/v1/admin/courses/:id/teachers/:facultyId` | `admin` | — | `200`: `{ "success": true, "data": { "message": "Teacher removed from course." } }` |

### Skills (`/api/v1/skills`, `/api/v1/users/me/skills`)
Not gated by `requireVerified`.
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/skills` | `student`, `faculty` | Query: `{ q? }` | `200`: `{ "success": true, "data": [{ "_id": "...", "skill_name": "TypeScript", "category": "..." }] }` |
| `POST` | `/api/v1/skills` | `student` | Body: `{ skill_name, category? }` | `201` (new) or `200` (existing): `{ "success": true, "data": { "_id": "...", "skill_name": "TypeScript", "category": "..." } }` |
| `GET` | `/api/v1/users/me/skills` | `student` | — | `200`: `{ "success": true, "data": [{ "skill_id": "...", "skill_name": "React", "category": "...", "skill_type": "offered", "proficiency_level": "advanced" }] }` |
| `PUT` | `/api/v1/users/me/skills` | `student` | Body: `{ skills: [{ skill_id, skill_type: "offered"\|"wanted", proficiency_level: "beginner"\|"intermediate"\|"advanced" }] }` (max 50) | `200`: `{ "success": true, "data": [{ "skill_id": "...", "skill_name": "React", "category": "...", "skill_type": "offered", "proficiency_level": "advanced" }] }` |

### Skill Requests (`/api/v1/skill-requests`)
Router requires `authenticate, requireRole('student'), requireVerified`.
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/skill-requests` | `student` (`requireVerified`) | Body: `{ skill_id, topic_description }` | `201`: `{ "success": true, "data": { "_id": "...", "skill_id": "...", "topic_description": "...", "status": "open" } }` |
| `GET` | `/api/v1/skill-requests` | `student` (`requireVerified`) | Query: `{ skill_id?, q?, page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 10 } }` |
| `GET` | `/api/v1/skill-requests/mine` | `student` (`requireVerified`) | Query: `{ page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 2 } }` |
| `GET` | `/api/v1/skill-requests/volunteered` | `student` (`requireVerified`) | Query: `{ page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 1 } }` |
| `GET` | `/api/v1/skill-requests/:id` | `student` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "_id": "...", ... } }` |
| `POST` | `/api/v1/skill-requests/:id/volunteer` | `student` (`requireVerified`) | — | `201`: `{ "success": true, "data": { "message": "You volunteered. The learner has been notified." } }` |
| `DELETE` | `/api/v1/skill-requests/:id/volunteer` | `student` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "message": "You withdrew your offer." } }` |
| `GET` | `/api/v1/skill-requests/:id/volunteers` | `student` (`requireVerified`) | — | `200`: `{ "success": true, "data": [...] }` |
| `POST` | `/api/v1/skill-requests/:id/select-mentor` | `student` (`requireVerified`) | Body: `{ volunteer_id }` | `200`: `{ "success": true, "data": { ... } }` |
| `POST` | `/api/v1/skill-requests/:id/cancel` | `student` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "message": "Request cancelled." } }` |

### Sessions (`/api/v1/sessions`)
Router requires `authenticate, requireRole('student'), requireVerified`.
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/sessions` | `student` (`requireVerified`) | Body: `{ request_id, session_mode: "online"\|"in_person", scheduled_at (ISO8601 future), meeting_link }` | `201`: `{ "success": true, "data": { "_id": "...", "status": "scheduled", ... } }` |
| `GET` | `/api/v1/sessions` | `student` (`requireVerified`) | Query: `{ status?: "scheduled"\|"completed"\|"cancelled", page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 3 } }` |
| `GET` | `/api/v1/sessions/:id` | `student` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "_id": "...", ... } }` |
| `PATCH` | `/api/v1/sessions/:id` | `student` (`requireVerified`) | Body: `{ session_mode?, scheduled_at?, meeting_link? }` (at least 1 field) | `200`: `{ "success": true, "data": { ... } }` |
| `POST` | `/api/v1/sessions/:id/complete` | `student` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "status": "completed", ... } }` |
| `POST` | `/api/v1/sessions/:id/cancel` | `student` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "status": "cancelled", ... } }` |
| `POST` | `/api/v1/sessions/:id/review` | `student` (`requireVerified`) | Body: `{ rating: 1..5, review_text? }` | `201`: `{ "success": true, "data": { "_id": "...", "rating": 5, ... } }` |

### Resources (`/api/v1/resources` & `/api/v1/admin/resources`)
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/resources` | `student`, `faculty` (`requireVerified`) | Multipart field `file` (PDF) + Body: `{ title, description?, course_id, faculty_id?, section? }` | `201`: `{ "success": true, "data": { "_id": "...", "title": "...", "status": "pending", "index_status": "pending" } }` |
| `GET` | `/api/v1/resources` | `student`, `faculty` (`requireVerified`) | Query: `{ q?, course_id?, course_code?, faculty_id?, department_id?, semester?, section?, sort?: "recent"\|"rating", page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 12 } }` |
| `GET` | `/api/v1/resources/mine` | `student`, `faculty` (`requireVerified`) | Query: `{ page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 4 } }` |
| `GET` | `/api/v1/resources/:id` | `student`, `faculty` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "_id": "...", "title": "...", "index_status": "indexed", ... } }` |
| `GET` | `/api/v1/resources/:id/download` | `student`, `faculty` (`requireVerified`) | — | `200`: PDF binary stream (`Content-Type: application/pdf`, `Content-Disposition: attachment; filename="..."`) |
| `GET` | `/api/v1/resources/:id/reviews` | `student`, `faculty` (`requireVerified`) | Query: `{ page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 2 } }` |
| `PUT` | `/api/v1/resources/:id/reviews` | `student`, `faculty` (`requireVerified`) | Body: `{ star_value: 1..5, review_text? }` | `200`: `{ "success": true, "data": { "_id": "...", "star_value": 5, ... } }` |
| `GET` | `/api/v1/admin/resources/pending` | `admin` | Query: `{ page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 3 } }` |
| `GET` | `/api/v1/admin/resources/:id/file` | `admin` | — | `200`: PDF binary stream |
| `POST` | `/api/v1/admin/resources/:id/approve` | `admin` | — | `200`: `{ "success": true, "data": { "_id": "...", "status": "approved", ... } }` |
| `POST` | `/api/v1/admin/resources/:id/reject` | `admin` | Body: `{ reason }` | `200`: `{ "success": true, "data": { "_id": "...", "status": "rejected", ... } }` |
| `POST` | `/api/v1/admin/resources/reindex-all` | `admin` | — | `200`: `{ "success": true, "data": { ... } }` |
| `POST` | `/api/v1/admin/resources/:id/reindex` | `admin` | — | `200`: `{ "success": true, "data": { ... } }` |

### Chat (`/api/v1/conversations`)
Router requires `authenticate, requireRole('student'), requireVerified`.
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/conversations` | `student` (`requireVerified`) | — | `200`: `{ "success": true, "data": [{ "_id": "...", "participants": [...], ... }] }` |
| `GET` | `/api/v1/conversations/:id/messages` | `student` (`requireVerified`) | Query: `{ before?: ISO8601, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { ... } }` |
| `POST` | `/api/v1/conversations/:id/messages` | `student` (`requireVerified`) | Body: `{ message_text }` | `201`: `{ "success": true, "data": { "_id": "...", "message_text": "...", "created_at": "..." } }` |

### Notifications (`/api/v1/notifications`)
Router requires `authenticate, requireRole('student', 'faculty')` (unverified allowed).
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications` | `student`, `faculty` | Query: `{ page?, limit?, is_read?: "true"\|"false" }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 5 } }` |
| `POST` | `/api/v1/notifications/read-all` | `student`, `faculty` | — | `200`: `{ "success": true, "data": { "message": "All notifications marked as read." } }` |
| `PATCH` | `/api/v1/notifications/:id/read` | `student`, `faculty` | — | `200`: `{ "success": true, "data": { "_id": "...", "is_read": true } }` |

### Admin (`/api/v1/admin`)
Router requires `authenticate, requireRole('admin')`.
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/dashboard` | `admin` | — | `200`: `{ "success": true, "data": { ... } }` |
| `GET` | `/api/v1/admin/verifications` | `admin` | Query: `{ page?, limit? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 2 } }` |
| `POST` | `/api/v1/admin/verifications/:userId/approve` | `admin` | — | `200`: `{ "success": true, "data": { "message": "Account verified." } }` |
| `POST` | `/api/v1/admin/verifications/:userId/reject` | `admin` | Body: `{ reason }` | `200`: `{ "success": true, "data": { "message": "Verification rejected." } }` |
| `GET` | `/api/v1/admin/users` | `admin` | Query: `{ page?, limit?, role?: "student"\|"faculty", account_status?: "active"\|"restricted"\|"suspended"\|"blocked", verification_status?: "pending"\|"verified"\|"rejected", q? }` | `200`: `{ "success": true, "data": [...], "meta": { "page": 1, "limit": 20, "total": 25 } }` |
| `GET` | `/api/v1/admin/users/:id` | `admin` | — | `200`: `{ "success": true, "data": { "user": { ... }, "profile": { ... } } }` |
| `PATCH` | `/api/v1/admin/users/:id/status` | `admin` | Body: `{ account_status: "active"\|"suspended"\|"blocked", reason? }` (`reason` required if not `active`) | `200`: `{ "success": true, "data": { ... } }` |

### AI (`/api/v1/ai`)
Router requires `authenticate, requireRole('student', 'faculty'), requireVerified`. `aiLimiter` applies to `POST /private-notes`, `POST /ask`, and `POST /interactions`.
| Method | Path | Allowed Roles | Request Body / Query | Example Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/ai/private-notes` | `student`, `faculty` (`requireVerified`) | Multipart field `file` (PDF) + Body: `{ title? }` | `201`: `{ "success": true, "data": { "interaction_id": "...", "title": "...", "chunk_count": 12 } }` |
| `POST` | `/api/v1/ai/ask` | `student`, `faculty` (`requireVerified`) | Body: `{ question, source_type: "approved_resource"\|"private_upload", resource_id?, interaction_id? }` | `200`: `{ "success": true, "data": { "interaction_id": "...", "answer": "...", "grounded": true, "citations": [{ "chunk_id": "...", "resource_id": "...", "title": "...", "section": 1, "snippet": "..." }] } }` |
| `POST` | `/api/v1/ai/interactions` | `student`, `faculty` (`requireVerified`) | Body: `{ interaction_type: "summary"\|"quiz", source_type: "approved_resource"\|"private_upload", resource_id?, interaction_id?, options?: { count: 1..10 } }` | `200`: `{ "success": true, "data": { "interaction_id": "...", "interaction_type": "summary", "source_title": "...", "result": { ... } } }` |
| `GET` | `/api/v1/ai/interactions` | `student`, `faculty` (`requireVerified`) | Query: `{ page?, limit? }` | `200`: `{ "success": true, "data": [{ "id": "...", "interaction_type": "ask", "source_type": "approved_resource", "title": "...", "created_at": "..." }], "meta": { "page": 1, "limit": 20, "total": 5 } }` |
| `GET` | `/api/v1/ai/interactions/:id` | `student`, `faculty` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "id": "...", "interaction_type": "ask", "source_type": "approved_resource", "resource_id": "...", "title": "...", "created_at": "...", "outputs": [{ "id": "...", "output_type": "qa", "prompt": "...", "response": "...", "citations": [...], "created_at": "..." }] } }` |
| `DELETE` | `/api/v1/ai/interactions/:id` | `student`, `faculty` (`requireVerified`) | — | `200`: `{ "success": true, "data": { "message": "Deleted." } }` |

---

## 2. Auth, Cookies, CORS & Socket.IO

- **Login & Admin Login Responses**:
  - `POST /api/v1/auth/login` (students & faculty) and `POST /api/v1/auth/admin/login` (admins) both return:
    `{ success: true, data: { access_token, user } }`
  - `user` is `publicUser(u)`: `{ id, name, email, role, is_email_verified, verification_status, account_status }`.
- **Refresh Cookie Settings**:
  - Cookie name: `refresh_token`
  - `httpOnly: true`
  - `secure: env.NODE_ENV === 'production'`
  - `sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax'`
  - `path: '/api/v1/auth'`
  - `maxAge`: derived from refresh token expiry (`tokenMaxAgeMs(s.refreshToken)`)
- **CORS Config**:
  - Express: `cors({ origin: env.CLIENT_URL, credentials: true })`
  - Socket.IO: `cors: { origin: env.CLIENT_URL, credentials: true }`
- **How Role, Verification & Account Status Reach the Client**:
  - Returned in `data.user` on `/auth/login`, `/auth/admin/login`, `/auth/refresh`, and `/auth/change-password`.
  - Also returned in `data.user` on `GET /api/v1/users/me` and `PATCH /api/v1/users/me` (alongside `institutional_id` and `verification_reject_reason?`).
- **Socket.IO Auth & Events**:
  - **Auth handshake**: Client passes `auth: { token: accessToken }`. Server verifies the JWT, requires `aud === 'app'`, `role` in `['student', 'faculty']`, and `account_status` not in `['suspended', 'blocked', 'deleted']`; otherwise rejects with `UNAUTHENTICATED`.
  - **Rooms**: On connection, socket joins `user:${userId}`.
  - **Client → Server**: `message:send` with `{ conversation_id, message_text }` and optional `ack` callback (`{ ok: true, message }` or `{ ok: false, error }`).
  - **Server → Client**: `message:new` and `notification:new` emitted to `user:${userId}`.

---

## 3. File Handling

- **PDF Upload (`uploadPdf`)**:
  - Multipart field name: `file` (`upload.single('file')`)
  - Memory storage, max size `MAX_UPLOAD_MB` MB, MIME type `application/pdf`, plus magic-byte check for `%PDF-`.
  - Used by `POST /api/v1/resources` and `POST /api/v1/ai/private-notes`.
- **Avatar Upload (`uploadAvatar`)**:
  - Multipart field name: `file` (`avatarUpload.single('file')`)
  - Memory storage, max size `5 MB`, MIME types `image/png` or `image/jpeg`, plus PNG/JPEG magic-byte check.
  - Used by `PUT /api/v1/users/me/avatar`.
- **Download / Preview**:
  - Files are stored in MongoDB `GridFSBucket` (`putFile`, `openFile`, `deleteFile` in `server/src/lib/storage.ts`).
  - `GET /api/v1/resources/:id/download` streams the PDF with `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="..."`.
  - `GET /api/v1/admin/resources/:id/file` streams the PDF for admin review.
  - `GET /api/v1/users/:id/avatar` streams the avatar image with `Cache-Control: private, max-age=3600`.

---

## 4. AI Integration

- **Checking `index_status`**:
  - There is no dedicated `/ai/index-status` endpoint.
  - The client reads `index_status` from the resource object returned by `GET /api/v1/resources/:id`, `GET /api/v1/resources/mine`, or `GET /api/v1/users/me/dashboard` (`resources.recent`).
  - Calling `/ai/ask` or `/ai/interactions` on an `approved_resource` whose `index_status !== 'indexed'` fails with an invalid-state error.
- **Streaming**:
  - Answers do **not** stream (no SSE or WebSocket). All AI endpoints return synchronous JSON responses.
- **Response Shapes**:
  - **Q&A (`POST /api/v1/ai/ask`)**:
    `{ interaction_id: string, answer: string, grounded: boolean, citations: [{ chunk_id: string, resource_id: string | null, title: string, section: number, snippet: string }] }`
  - **Summary (`POST /api/v1/ai/interactions`, `interaction_type: "summary"`)**:
    `{ interaction_id: string, interaction_type: "summary", source_title: string, result: { summary: string, easy_explanation: string, key_points: string[] } }`
  - **Quiz (`POST /api/v1/ai/interactions`, `interaction_type: "quiz"`)**:
    `{ interaction_id: string, interaction_type: "quiz", source_title: string, result: { questions: [{ question: string, options: [{ key: "A"|"B"|"C"|"D", text: string }], correct_key: "A"|"B"|"C"|"D", explanation: string }] } }`

---

## 5. Client (`client/`)

### `client/src/` Files
- `client/src/App.tsx`: Root React component setting up `BrowserRouter` with a single placeholder `/` route (`SkillBridge 🚀`).
- `client/src/index.css`: Tailwind CSS entry file importing `@tailwind base`, `@tailwind components`, and `@tailwind utilities`.
- `client/src/main.tsx`: React DOM entry point mounting `<App />` inside `React.StrictMode` on `#root`.
- `client/src/vite-env.d.ts`: TypeScript triple-slash reference for Vite client types (`vite/client`).
- Empty placeholder directories (each containing only `.gitkeep`): `components/`, `context/`, `hooks/`, `pages/`, `services/`, `utils/`.

### `client/package.json` Dependencies
- **Dependencies**: `axios` (`^1.6.0`), `react` (`^18.2.0`), `react-dom` (`^18.2.0`), `react-router-dom` (`^6.21.0`)
- **DevDependencies**: `@types/react` (`^18.2.0`), `@types/react-dom` (`^18.2.0`), `@vitejs/plugin-react` (`^4.2.0`), `autoprefixer` (`^10.4.16`), `postcss` (`^8.4.32`), `tailwindcss` (`^3.4.0`), `typescript` (`^5.3.0`), `vite` (`^5.0.0`)

---

## 6. Code vs. `documentation/` Differences

1. **Socket.IO `conversation:join` event**: `07-api-specification.md` §7 and `03-architecture-and-project-structure.md` §7 specify a `conversation:join` client event and per-conversation rooms. `server/src/sockets/index.ts` only joins `user:${userId}` and only listens for `message:send`.
2. **Undocumented avatar GET endpoint**: `server/src/modules/users/users.routes.ts` implements `GET /api/v1/users/:id/avatar`, which is not listed in `07-api-specification.md` §3.
3. **GridFS streaming instead of signed URLs**: `03-architecture-and-project-structure.md` §9 describes signed URLs for uploads/private notes. `server/src/lib/storage.ts` uses MongoDB GridFS and streams files through authenticated Express routes.
4. **Client structure & TanStack Query**: `03-architecture-and-project-structure.md` §1 & §6 specify `@tanstack/react-query` and `client/src/{routes, features, lib, styles}`. `client/package.json` has `axios` + `react-router-dom` (no TanStack Query), and `client/src/` uses `{components, context, hooks, pages, services, utils}`.
5. **Backend `controllers/` and `services/` folders**: `03-architecture-and-project-structure.md` §4 describes `controller` + `service` files per module. `server/src/modules/*/` only has `*.routes.ts`, `*.schemas.ts`, and `*.service.ts` (route handlers call services directly), while `server/src/controllers/`, `routes/`, `services/`, and `types/` are empty `.gitkeep` folders.
6. **Tests & `packages/shared`**: `03-architecture-and-project-structure.md` §3 and `07-api-specification.md` §12 mention module tests and optional `packages/shared`, neither of which exists in the repo.

---

## 7. Running Locally & Seed Data

### Running the Server (`server/`)
```bash
cd server
npm install
npm run seed          # optional: seeds departments, courses, skills, and admin (if configured)
npm run dev           # starts ts-node-dev on src/index.ts
```
Other server scripts: `npm run build` (`tsc`), `npm start` (`node dist/index.js`), `npm run sync-indexes`, `npm run ai:check`.

### Running the Client (`client/`)
```bash
cd client
npm install
npm run dev           # starts Vite dev server
```
Other client scripts: `npm run build` (`tsc && vite build`), `npm run preview` (`vite preview`).

### Seed Data (`server/src/seed/seed.ts`)
- **Departments (3)**: `CSE`, `EEE`, `BBA`
- **Courses (3)**: `CSE4104`, `CSE3101`, `CSE2101`
- **Skills (7)**: `TypeScript`, `React`, `Node.js`, `MongoDB`, `Data Structures & Algorithms`, `Machine Learning`, `UI/UX Design`
- **Admin User (optional)**: Created if `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set in the environment; otherwise skipped.
