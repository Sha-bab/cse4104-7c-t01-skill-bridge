# 03 — Non-Functional Requirements

> `NFR-01`–`NFR-20` from the SRS. The **"How to meet"** and **"Verify"** columns are implementation guidance derived from the stack in `08`; they do not change the requirement.

## 1. Performance

| ID | Requirement | How to meet | Verify |
|---|---|---|---|
| NFR-01 | Pages load within 3 s under normal load. | Vite code-splitting, lazy routes, image optimisation, CDN-hosted frontend | Lighthouse / manual timing |
| NFR-02 | Standard API requests respond within 2 s. | Indexes (see `06` §6), pagination, projection, no N+1 queries | Integration timing, load test |
| NFR-03 | AI responses (summary, quiz, etc.) within 15 s for typical-length notes. | Pre-indexed chunks, bounded context size, timeout + retry, streaming for Q&A (see `09`) | Timed AI tests on sample notes |
| NFR-04 | Chat messages delivered within 2 s. | WebSocket push; REST fallback (DEC-14) | WS latency test |

## 2. Security

| ID | Requirement | How to meet | Verify |
|---|---|---|---|
| NFR-05 | Passwords securely hashed, never plain text. | bcrypt; never log/return hashes | Unit test: stored value ≠ input; response schema excludes hash |
| NFR-06 | Client–server over HTTPS. | HTTPS in hosting; HSTS; secure cookies | Deployment check |
| NFR-07 | RBAC: users can't access faculty/admin functions; faculty can't access admin functions. | `requireRole()` middleware on every route; deny by default | Route-by-role test matrix (from `04`) |
| NFR-08 | Admin panel separately protected; sessions expire after inactivity. | Separate admin login endpoint + route tree; short admin access-token TTL; idle timeout | Auth tests |
| NFR-09 | Uploads validated for type (PDF/video/image) and size; scanned/sanitised. | MIME + magic-byte check, size limits, sanitised filenames, malware scan step (tool TBD), no direct execution paths | Upload abuse tests |
| NFR-10 | Report screenshots and private chats visible only to authorised parties. | Ownership/participant checks; signed, expiring URLs for evidence | Access-control tests |

Additional baseline (derived, not in SRS): input validation on every route, rate limiting on auth/OTP/AI endpoints, CORS allow-list, helmet headers, no secrets in repo.

## 3. Usability and Compatibility

| ID | Requirement | How to meet | Verify |
|---|---|---|---|
| NFR-11 | Responsive: desktop, tablet, mobile browsers. | Tailwind responsive utilities, mobile-first (`design.md`) | Device-width checks |
| NFR-12 | Recent Chrome, Firefox, Edge, Safari. | Avoid non-standard APIs; test matrix | Cross-browser smoke test |
| NFR-13 | New user can upload a note or send a skill request without training. | Short forms, inline help, clear empty states | Usability walkthrough with a new user |

## 4. Reliability and Availability

| ID | Requirement | How to meet | Verify |
|---|---|---|---|
| NFR-14 | ≥ 99% availability. | Managed hosting (Render/Railway, Vercel/Netlify), health endpoint, uptime monitor | Monitor reports |
| NFR-15 | Regular automated backups of DB and uploaded files. | Atlas backups; storage provider versioning/backups | Restore test |

## 5. Scalability and Maintainability

| ID | Requirement | How to meet | Verify |
|---|---|---|---|
| NFR-16 | Support ≥ 1,000 concurrent users, scalable further. | Stateless API (JWT), connection pooling, indexed queries, background jobs for heavy work | Load test (target 1,000 concurrent) |
| NFR-17 | Modular code so new features (e.g. new AI tools) can be added easily. | Domain modules (`08` §4); AI **tool registry** (`09` §6) | Code review checklist |

## 6. Privacy and Data Protection

| ID | Requirement | How to meet | Verify |
|---|---|---|---|
| NFR-18 | Email/ID not shown to others except where a feature requires it (e.g. faculty research interest). | Public-profile serializer omits `email`, `institutional_id` | Serializer tests |
| NFR-19 | Users can request deletion of account and personal data. | Deletion request flow (DEC-21) | Manual + test |
| NFR-20 | Notes uploaded to AI are used only for the requesting user and not shown to others. | Private chunks filtered by `owner_id` in vector search; private files in private storage | Cross-user retrieval test (must fail) |

## 7. Constraints and Assumptions (SRS §3.7)
- Web application; requires internet.
- AI features depend on an external AI service/API.
- Online sessions rely on external meeting links (see DEC-06).
- Admins are responsible for timely review of notes and reports.
