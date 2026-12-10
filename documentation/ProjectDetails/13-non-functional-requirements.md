# 13 — Non-Functional Requirements (MVP)

> `NFR-01`–`NFR-20` are from the SRS. "How to meet" and "Verify" are implementation guidance. The **MVP level** column says how far this semester goes.
> Levels: **Full** = meet as written · **Reduced** = meet a smaller target, document the deviation · **Deferred** = not this semester (document as a known gap in the report).

## 1. Performance

| ID | Requirement | MVP level | How to meet | Verify |
|---|---|---|---|---|
| NFR-01 | Pages load within 3 s | Full | Vite code-splitting, lazy routes, CDN frontend | Lighthouse |
| NFR-02 | API responds within 2 s | Full | Indexes (`05` §6), pagination, no N+1 | Integration timing |
| NFR-03 | AI responses within 15 s (typical notes) | Full | Pre-indexed chunks, bounded context, ~12 s timeout + retry, stream Q&A | Timed AI tests |
| NFR-04 | Chat delivered within 2 s | Full | Socket.IO push, REST fallback | Latency test |

## 2. Security

| ID | Requirement | MVP level | How to meet | Verify |
|---|---|---|---|---|
| NFR-05 | Passwords hashed | Full | bcrypt; never log/return hashes | Unit test |
| NFR-06 | HTTPS | Full | Host HTTPS, HSTS, secure cookies | Deployment check |
| NFR-07 | RBAC | Full | `requireRole` deny-by-default (`04`) | Role-matrix tests |
| NFR-08 | Admin panel separate; idle expiry | Full | Separate login/route tree; short admin token TTL | Auth tests |
| NFR-09 | Upload validation; scanned/sanitised | **Reduced** | PDF only; MIME + magic bytes; size cap; sanitised names; random keys. **Malware scanning deferred.** | Upload abuse tests |
| NFR-10 | Private chats visible only to authorised parties | Full | Participant checks | Access-control tests |

Baseline: input validation on every route, rate limits on auth/OTP/AI/uploads, CORS allow-list, helmet, no secrets in repo.
(Report-screenshot protection in the SRS applies to CUT reporting.)

## 3. Usability and compatibility

| ID | Requirement | MVP level | How to meet | Verify |
|---|---|---|---|---|
| NFR-11 | Responsive | Full | Tailwind mobile-first (`12`) | Device-width checks |
| NFR-12 | Chrome, Firefox, Edge, Safari | Full | Standard APIs | Smoke test |
| NFR-13 | New user can upload a note / post a request without training | Full | Short forms, inline help | Walkthrough with a new user |

## 4. Reliability

| ID | Requirement | MVP level | How to meet | Verify |
|---|---|---|---|---|
| NFR-14 | ≥ 99% availability | **Reduced** | Managed hosting, `/health`, uptime monitor. Free-tier cold starts may break the target; report measured uptime | Monitor |
| NFR-15 | Automated backups (DB + files) | **Reduced** | Atlas backups if the tier allows; otherwise scheduled `mongodump`; storage-provider versioning | Restore test once |

## 5. Scalability and maintainability

| ID | Requirement | MVP level | How to meet | Verify |
|---|---|---|---|---|
| NFR-16 | ≥ 1,000 concurrent users | **Reduced** | Stateless API (JWT), pooling, indexes, async indexing. Smoke load test at a smaller number; document result | k6/Artillery |
| NFR-17 | Modular code; new AI tools easy | Full | Domain modules (`03` §4); AI tool registry (`10` §6) | Code review |

## 6. Privacy

| ID | Requirement | MVP level | How to meet | Verify |
|---|---|---|---|---|
| NFR-18 | Email/ID not shown to others | Full | Public-profile serializer omits them (no exception flow in MVP) | Serializer tests |
| NFR-19 | Users can request account deletion | **Deferred** (DEC-21) | Document as known gap | — |
| NFR-20 | AI-uploaded notes private to uploader | Full | `owner_id` filter in vector search; private storage | Cross-user retrieval test (must fail) |

## 7. Constraints and assumptions
- Web app, internet required.
- AI depends on an external API (Gemini by default).
- Online sessions use meeting links pasted by users.
- Admins review notes and ID verifications in a timely way.

## 8. Deviations to state in the project report
NFR-09 (no malware scan), NFR-14 (best-effort uptime), NFR-15 (tier-dependent backups), NFR-16 (smaller load target), NFR-19 (deferred).
