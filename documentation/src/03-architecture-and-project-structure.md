# 03 — Architecture and Project Structure (MVP)

> Source: Proposal §5, System Architecture Diagram, NFRs. Items marked *(proposed)* are not in the sources.

## 1. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite (TypeScript), React Router, Tailwind CSS, TanStack Query |
| Backend | Node.js + Express (TypeScript) |
| Database | MongoDB Atlas + Mongoose |
| Vector search | MongoDB Atlas Vector Search |
| Auth | JWT access + refresh tokens; bcrypt |
| File storage | Cloudinary **or** S3 / Cloudflare R2 (pick one; behind adapter) |
| AI | Gemini API for LLM + embeddings (DEC-15), behind adapters; OpenAI swappable |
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
├─ app.ts · server.ts          # express + http/socket bootstrap
├─ config/                     # env validation
├─ middleware/                 # authenticate, requireRole, requireVerified, validate, upload, rateLimit, errorHandler
├─ lib/                        # adapters: storage, mailer, llm, embeddings
├─ jobs/                       # indexing job (in-process)
├─ sockets/                    # chat + notification gateway
├─ utils/                      # logger, pagination, serializers, errors, pdf validation
└─ modules/
   ├─ auth/            ├─ users/ (profile, skills)    ├─ courses/ (departments, courses, teachers)
   ├─ resources/       ├─ skill-requests/ (requests, volunteers)
   ├─ sessions/        ├─ chat/            ├─ notifications/
   ├─ ai/ (ingestion, retrieval, tools/*, interactions)
   └─ admin/ (dashboard, verifications, users)
```

Each module owns its model(s), validation schemas, service (rules from `06-business-rules.md`), controller, routes, tests. **Cross-module calls go through the other module's service.**

**Request lifecycle:** route → `authenticate` → `requireRole` → `requireVerified` → `validate` → controller → service (rules + ownership) → model/adapters → serializer → envelope.

## 5. Adapters

| Adapter | Interface | Implementations |
|---|---|---|
| `storage` | `put(file, visibility) → key`, `getSignedUrl(key, ttl)`, `delete(key)` | Cloudinary / S3 / R2 |
| `mailer` | `send(to, template, data)` | Resend / SendGrid / Brevo |
| `llm` | `complete(messages, opts) → text/JSON` | Gemini (default), OpenAI |
| `embeddings` | `embed(texts[]) → number[][]` | Gemini (default) |

Malware scanning is not an adapter in MVP: use MIME + magic-byte + size checks (`13` NFR-09).

## 6. Frontend structure

```
client/src/
├─ main.tsx · App.tsx
├─ routes/        # public, student/faculty (guarded), admin (separate tree)
├─ features/      # auth, profile, resources, skills, sessions, chat, ai, notifications, admin
│   └─ <feature>/ { api.ts · components/ · pages/ · types.ts }
├─ components/    # shared UI
├─ hooks/         # useAuth, useSocket, useDebounce
├─ lib/           # apiClient (+refresh), queryClient, socket
└─ styles/
```
Rules: server state only through TanStack Query; no raw `fetch` in components; role guards on routes; admin panel is a **separate route tree and login**.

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

## 10. Environment variables *(names proposed)*

```
# server
NODE_ENV, PORT, CLIENT_ORIGIN, MONGODB_URI
JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL, BCRYPT_ROUNDS
STORAGE_PROVIDER, STORAGE_BUCKET, STORAGE_KEY, STORAGE_SECRET
EMAIL_PROVIDER, EMAIL_API_KEY, EMAIL_FROM
LLM_PROVIDER, LLM_MODEL, GEMINI_API_KEY, OPENAI_API_KEY
EMBEDDING_MODEL, EMBEDDING_DIM
ALLOWED_EMAIL_DOMAINS, MAX_UPLOAD_MB
ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD
# client
VITE_API_BASE_URL, VITE_WS_URL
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
