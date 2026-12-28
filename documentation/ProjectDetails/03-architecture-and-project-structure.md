# 03 — Architecture and Project Structure (MVP)

> Source: Proposal §5, System Architecture Diagram, NFRs. Items marked *(proposed)* are not in the sources.

## 1. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite (TypeScript), React Router, Tailwind CSS, axios, socket.io-client |
| Backend | Node.js + Express (TypeScript) |
| Database | MongoDB Atlas + Mongoose |
| Vector search | MongoDB Atlas Vector Search |
| Auth | JWT access + refresh tokens; bcrypt |
| File storage | MongoDB GridFS (`lib/storage.ts`, bucket `STORAGE_BUCKET_NAME`, default `uploads`) |
| AI | Gemini API (`gemini-3.5-flash` + `gemini-embedding-001` at 768 dims) via plain HTTP (`lib/geminiHttp.ts`, `lib/llm.ts`, `lib/embeddings.ts`) |
| Email | Resend, SendGrid or Brevo (pick one; behind adapter) |
| Real-time | Socket.IO (DEC-14) |
| Deployment | Vercel/Netlify (frontend), Render/Railway (backend), GitHub Actions (CI) |

Removed for MVP: Google Calendar API (users paste meeting links, DEC-06).

## 2. Layered architecture

```mermaid
flowchart TB
  subgraph FE["Frontend: React + Vite + Tailwind"]
    S["Student/Faculty UI: notes, AI, skills, chat"]
    AD["Admin panel: verifications, approvals, users, courses"]
  end
  FE <-->|"HTTPS, REST, WebSocket"| BE
  subgraph BE["Backend: Node + Express (TS)"]
    A1["Auth and RBAC"]
    A2["Notes: upload, approval, reviews"]
    A3["Skill exchange: requests, sessions, chat"]
    A4["AI: ingestion, retrieval, tools"]
  end
  BE <--> DB["MongoDB Atlas + Vector Search"]
  BE <--> ST["File storage"]
  BE <--> AI["Gemini API: LLM + embeddings"]
  BE <--> EM["Email service"]
```

## 3. Repository layout (DEC-13)

```
skill-bridge/
├─ docs/                 # this doc set
├─ client/               # React + Vite (TS)
├─ server/               # Express (TS)
├─ packages/shared/      # optional: shared types, enums, zod schemas
├─ .github/workflows/ci.yml
└─ README.md
```

## 4. Backend structure

```
server/src/
├─ app.ts · index.ts           # express + http/socket bootstrap
├─ config/                     # env validation (env.ts, db.ts)
├─ middleware/                 # authenticate, requireRole, requireVerified, validate, upload, rateLimit, errorHandler
├─ lib/                        # storage (GridFS), mailer (Resend/console), geminiHttp, llm, embeddings
├─ models/                     # 29 Mongoose models + index.ts
├─ seed/                       # seed.ts, syncIndexes.ts, checkGemini.ts
├─ sockets/                    # index.ts + emitter.ts (chat + notification gateway)
├─ utils/                      # asyncHandler, errors, ids, pagination, response, search, tokens
└─ modules/
   ├─ auth/            ├─ users/ (profile)         ├─ courses/ (departments, courses, teachers)
   ├─ skills/          ├─ resources/               ├─ skill-requests/ (requests, volunteers)
   ├─ sessions/        ├─ chat/                    ├─ notifications/
   ├─ ai/ (ai.indexing, ai.service, ai.tools, ai.schemas, ai.routes)
   └─ admin/ (dashboard, verifications, users)
```

Each module owns its model(s), validation schemas, service (rules from `06-business-rules.md`), controller, routes, tests. **Cross-module calls go through the other module's service.**

**Request lifecycle:** route → `authenticate` → `requireRole` → `requireVerified` → `validate` → controller → service (rules + ownership) → model/adapters → serializer → envelope.

## 5. Adapters

| Adapter | Interface | Implementations |
|---|---|---|
| `storage` | `putFile(buffer, name, type) → key`, `openFile(key)`, `deleteFile(key)` | MongoDB GridFS |
| `mailer` | `sendMail({ to, subject, text })` | Resend (console log in dev if `RESEND_API_KEY` omitted) |
| `llm` | `generateValidated(system, user, schema)` | Gemini (`GEMINI_CHAT_MODEL`) |
| `embeddings` | `embedTexts(texts, kind) → number[][]` | Gemini (`GEMINI_EMBEDDING_MODEL`, `EMBEDDING_DIM`) |

Malware scanning is not an adapter in MVP: use MIME + magic-byte + size checks (`13` NFR-09).

## 6. Frontend structure *(implemented)*

```
client/src/
├─ main.tsx · App.tsx          # route table; AuthProvider + RealtimeProvider wrap the router
├─ pages/                      # one file per screen
│   ├─ public: Landing, Login (student/faculty + admin via prop), Register, VerifyEmail, Status
│   ├─ student/faculty: Dashboard, Profile, PublicProfile, Notes, NoteDetail, Upload, MyNotes,
│   │                    AiAssistant, AiHistory, SkillExchange, RequestDetail, Chat, Notifications
│   └─ admin: AdminDashboard, Verifications, NoteApprovals, AdminUsers, AdminCourses
├─ components/                 # Layout (sidebar + mobile tab bar, role guard), Logo, Avatar, ui.tsx (StatusChip, Stars, helpers)
├─ context/                    # AuthContext (user, login, logout), Realtime (Socket.IO, unread count, toast)
├─ services/api.ts             # axios client, in-memory token, single-flight refresh, errorText, openPdf
├─ hooks/ · utils/             # reserved
└─ index.css                   # Tailwind layers, component classes (.btn, .card, .input), focus + reduced-motion rules
```
Rules: no raw `fetch` in components (use `services/api.ts`); role guards live in `components/Layout.tsx` (`<Layout />` for student/faculty, `<Layout admin />` for admin); admin is a separate route tree and login; PDFs and avatars are fetched as blobs because they sit behind the Bearer token. `features/<name>/` and TanStack Query from the original plan were **not** adopted (DEC-26).

## 7. Real-time
- Socket.IO authenticates with the access token on connect; per-user room and per-conversation rooms.
- Emits `message:new`, `notification:new`. **Persist first, then emit.**

## 8. Background jobs
- **Indexing job:** on approval or private upload → extract → chunk → embed → store; updates `resource.index_status`. In-process queue; do not block upload/approval.

## 9. Security design

| Concern | Design | NFR |
|---|---|---|
| Passwords | bcrypt, cost ≥ 10 | 05 |
| Transport | HTTPS, HSTS, secure cookies | 06 |
| RBAC | `requireRole` deny-by-default + service ownership checks | 07 |
| Admin | separate login, token audience, idle expiry | 08 |
| Uploads | MIME + magic-byte, size limit, random storage keys, private storage for private notes, signed URLs | 09, 20 |
| Data exposure | serializers strip `email`, `institutional_id`, hashes | 18 |
| Abuse | rate limits on auth, OTP, AI, uploads | — |
| Headers/CORS | helmet; allow-list frontend origin | — |
| Prompt injection | note text is data, never instructions | — |
| Secrets | env only | — |

## 10. Environment variables *(implemented)*

```
# server
NODE_ENV, PORT, MONGODB_URI, CLIENT_URL
JWT_SECRET, JWT_EXPIRES_IN, JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES_IN
OTP_EXPIRES_MINUTES, EMAIL_FROM, RESEND_API_KEY
GEMINI_API_KEY, GEMINI_CHAT_MODEL, GEMINI_EMBEDDING_MODEL, EMBEDDING_DIM
ATLAS_VECTOR_INDEX, AI_MIN_SCORE
ALLOWED_EMAIL_DOMAINS, MAX_UPLOAD_MB
STORAGE_PROVIDER, STORAGE_BUCKET_NAME
SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
# client
VITE_API_BASE_URL
```
Commit `.env.example` with names only.

## 11. Deployment and CI

| Part | Host |
|---|---|
| Frontend | Vercel or Netlify |
| Backend | Render or Railway (WebSocket-capable) |
| DB | MongoDB Atlas |
| CI | GitHub Actions: install → lint → type-check → test → build on PR; deploy on `main` |

Environments: `development`, `production`.

## 12. Observability
Structured logs (no secrets, no note content), request IDs, `/health`, uptime monitor.
