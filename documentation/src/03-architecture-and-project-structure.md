# 08 — Architecture and Project Structure

> Source: Proposal §5, System Architecture Diagram, NFRs. This file **replaces a separate `trd.md`**. Items marked *(proposed)* are not in the sources.

## 1. Technology stack (from Proposal §5)

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React + Vite, React Router, Tailwind CSS, TanStack Query | Responsive UI and data fetching |
| Backend | Node.js + Express (**TypeScript**) | REST API, business logic, RBAC |
| Database | MongoDB Atlas + Mongoose | Users, notes, reviews, requests, sessions, messages |
| Vector search | MongoDB Atlas Vector Search | Embeddings for RAG and recommendations |
| Auth | JWT + refresh tokens; bcrypt | Secure login/sessions |
| File storage | Cloudinary **or** AWS S3 / Cloudflare R2 | Notes, images, videos |
| AI | LLM API (ChatGPT primary; Gemini optional) + embedding model | Q&A, summaries, quizzes, flashcards, viva, note checker |
| Video meetings | Google Calendar API (Meet links) | Online peer sessions |
| Email | Resend, SendGrid, or Brevo | OTP codes, notifications |
| Deployment | Vercel/Netlify (frontend), Render/Railway (backend), GitHub Actions (CI) | Hosting + automated builds |
| Real-time | WebSocket (library: DEC-14) | Chat, live notifications |

Choices still open between alternatives: storage provider, email provider, LLM default, embedding model, WS library (DEC-14/15). Wrap each in an **adapter interface** so the choice is swappable (§5).

## 2. Layered architecture

```mermaid
flowchart TB
  subgraph FE["Frontend: React + Vite + Tailwind"]
    S["Student UI: feed, notes, AI chat"]
    F["Faculty UI: classes, research posts"]
    AD["Admin panel: approvals, reports"]
  end
  FE <-->|"HTTPS, REST, WebSocket"| BE
  subgraph BE["Backend: Node.js + Express (TypeScript)"]
    A1["Auth and RBAC: JWT, bcrypt, roles"]
    A2["Notes and feed: approval, search"]
    A3["Skill sessions: requests, chat"]
    A4["RAG and AI: prompts, retrieval"]
  end
  BE <--> DB["MongoDB Atlas: Mongoose + Vector Search"]
  BE <--> ST["File storage: Cloudinary / S3 / R2"]
  BE <--> AI["AI services: ChatGPT API, Embedding model, Gemini optional"]
  BE <--> EXT["External APIs: Google Calendar (Meet), Email service"]
```

Built in this project: frontend, backend modules, Mongoose collections, vector index. Third-party: AI APIs, storage, Google Calendar, email, hosting/CI.

## 3. Repository layout *(proposed — DEC-13)*

Monorepo because frontend and backend deploy to different hosts but share contracts/docs.

```
skill-bridge/
├─ docs/                      # this documentation set (00…09, prd, plan, appflow, design)
├─ client/                    # React + Vite
├─ server/                    # Express + TypeScript
├─ packages/shared/           # optional: shared types, enums, validation schemas
├─ .github/workflows/ci.yml   # lint, type-check, test, build
├─ CLAUDE.md                  # (optional) points the agent to docs/00-index-and-conventions.md
└─ README.md
```

## 4. Backend structure (modular — NFR-17)

```
server/src/
├─ app.ts                     # express app, middleware wiring
├─ server.ts                  # http + websocket bootstrap
├─ config/                    # env validation, constants
├─ middleware/                # authenticate, requireRole, validate, upload, rateLimit, errorHandler
├─ lib/                       # adapters (see §5): storage, mailer, meet, llm, embeddings, fileScan
├─ jobs/                      # indexing queue, session reminders (DEC-20)
├─ sockets/                   # chat + notification gateway
├─ utils/                     # logger, pagination, serializers, errors
└─ modules/
   ├─ auth/            routes · controller · service · schema(validation) · types
   ├─ users/           (profile, skills, projects, dashboard)
   ├─ courses/         (departments, courses, course_faculty)
   ├─ resources/       (upload, approval, search, reviews, interactions, stars)
   ├─ feed/            (posts, comments, leaderboard)
   ├─ skill-requests/  (requests, volunteers)
   ├─ sessions/        (sessions, reviews, meet link)
   ├─ chat/            (conversations, messages)
   ├─ notifications/
   ├─ ai/              (ingestion, retrieval, tools/*, interactions)
   ├─ reports/         (reports, moderation actions)
   ├─ admin/           (dashboard, verifications, users, stats)
   └─ faculty/         (classes/seminars, research interests, student search)
```

Each module owns: Mongoose model(s), validation schemas, service (business rules from `01`), controller, routes, tests. **Cross-module calls go through the other module's service, never its model.**

**Request lifecycle:** route → `authenticate` → `requireRole` → `validate` → controller → service (rules, ownership checks) → model/adapters → serializer → response envelope.

## 5. Adapters (swappable third parties)

| Adapter | Interface (example) | Implementations |
|---|---|---|
| `storage` | `put(file, visibility) → key`, `getSignedUrl(key, ttl)`, `delete(key)` | Cloudinary / S3 / R2 |
| `mailer` | `send(to, template, data)` | Resend / SendGrid / Brevo |
| `meet` | `createMeetLink({start, end, attendees}) → url` | Google Calendar API |
| `llm` | `complete(messages, opts) → text/JSON` | OpenAI (ChatGPT), Gemini |
| `embeddings` | `embed(texts[]) → number[][]` | provider per DEC-15 |
| `fileScan` | `scan(buffer) → ok/infected` | tool TBD (NFR-09) |

## 6. Frontend structure

```
client/src/
├─ main.tsx · App.tsx
├─ routes/            # route tree: public, student/faculty (guarded), admin (separate tree)
├─ features/          # mirrors backend modules: auth, profile, resources, feed, skills, sessions, chat, ai, notifications, admin, faculty
│   └─ <feature>/ { api.ts (TanStack Query hooks) · components/ · pages/ · types.ts }
├─ components/        # shared UI (Button, Modal, Table, FormField, EmptyState, FileUpload …)
├─ hooks/             # useAuth, useSocket, useDebounce
├─ lib/               # apiClient (axios/fetch + refresh logic), queryClient, socket, formatters
└─ styles/            # Tailwind config/entry
```
Rules: server state only through TanStack Query; no direct `fetch` in components; route guards by role; admin panel is a **separate route tree and login page** (NFR-08).

## 7. Real-time
- WebSocket gateway authenticates with the access token at connect, joins per-user room and per-conversation rooms.
- Emits `message:new`, `notification:new`. Persist first, then emit (so history is authoritative).

## 8. Background jobs *(proposed)*
- **Indexing job:** on approval or private upload → extract text → chunk → embed → store (`09`). Updates `resource.index_status`.
- **Reminder job:** session reminders (DEC-20).
- Start in-process (simple queue); move to a worker if load requires.

## 9. Security design (maps to NFRs)

| Concern | Design | NFR |
|---|---|---|
| Passwords | bcrypt, cost factor ≥ 10 *(proposed)* | 05 |
| Transport | HTTPS, HSTS, secure cookies | 06 |
| RBAC | `requireRole` deny-by-default + service ownership checks | 07 |
| Admin | separate login/token audience, idle expiry | 08 |
| Uploads | MIME + magic-byte validation, size limit, scan, random storage keys, private bucket for private notes/evidence, signed URLs | 09, 10, 20 |
| Data exposure | serializers strip `email`, `institutional_id`, hashes | 18 |
| Abuse | rate limits on auth, OTP, AI, uploads | — |
| Headers/CORS | helmet; allow-list frontend origin | — |
| Prompt injection | treat note text as data, never instructions (`09`) | — |
| Secrets | env vars only; never committed | — |

## 10. Environment variables *(names proposed)*

```
# server
NODE_ENV, PORT, CLIENT_ORIGIN
MONGODB_URI
JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL
BCRYPT_ROUNDS
STORAGE_PROVIDER, STORAGE_BUCKET, STORAGE_KEY, STORAGE_SECRET (provider-specific)
EMAIL_PROVIDER, EMAIL_API_KEY, EMAIL_FROM
OPENAI_API_KEY, GEMINI_API_KEY, LLM_PROVIDER, LLM_MODEL, EMBEDDING_MODEL, EMBEDDING_DIM
GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN (Calendar/Meet)
ALLOWED_EMAIL_DOMAINS   # DEC-08
# client
VITE_API_BASE_URL, VITE_WS_URL
```
Commit a `.env.example` with names only.

## 11. Deployment and CI

| Part | Host (Proposal) |
|---|---|
| Frontend | Vercel or Netlify |
| Backend | Render or Railway (WebSocket-capable plan required) |
| DB | MongoDB Atlas (backups: NFR-15) |
| CI | GitHub Actions: install → lint → type-check → test → build on every PR; deploy on `main` |

Environments *(proposed)*: `development` (local), `production`. Add `staging` only if time allows.

## 12. Observability *(proposed)*
Structured logs (no secrets, no note content), request IDs, `/health` endpoint, uptime monitor (NFR-14), error tracking optional.

## 13. Testing approach
Unit (services), integration (routes with in-memory or test Mongo), role-matrix tests from `04`, AI tests with mocked `llm`/`embeddings` adapters plus a small real-call smoke test. Detail: `plan.md` §4.
