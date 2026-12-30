# Backend Readiness Audit

## A. Verdict

**READY WITH FIXES** — The backend boots cleanly, passes its route test, has CORS/cookies/Socket.IO/trust-proxy configured for cross-domain deployment, and enforces role/verification guards, but requires verifying/seeding the admin credentials in MongoDB and running a full end-to-end authenticated pass with a seeded admin token.

---

## B. Blocking Issues

1. **Seeded admin login (`admin@skillbridge.local` / `AdminPassword123!`) returns `401 UNAUTHENTICATED`**
   - **Failing request**: `POST /api/v1/auth/login` with `{ "identifier": "admin@skillbridge.local", "password": "<redacted>" }`
   - **What happened**: Returned `401 {"success":false,"error":{"code":"UNAUTHENTICATED","message":"Invalid credentials."}}`. `npx tsx src/seed/seed.ts` skips creating the admin if an admin record already exists in MongoDB with different credentials.
   - **Suggested minimal fix**: Reset the existing admin's password in MongoDB or update `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `server/.env` to match the seeded admin.

---

## C. Recommended Changes

1. **Fix `npm run dev` / `npm run build` compatibility with TypeScript 7 (`server/package.json` & `server/tsconfig.json`)**: `ts-node-dev` fails with `TypeError: Cannot read properties of undefined (reading 'fileExists')` under `typescript@7.0.2`, and `tsc` errors on deprecated `baseUrl`. Running via `npx tsx src/index.ts` works cleanly.
2. **Add an automated integration test suite** covering auth refresh rotation, admin user/resource approval, skill-exchange workflow, and AI endpoints.

---

## D. Checklist Table

| Item | Status | Evidence |
| :--- | :--- | :--- |
| **Step 1: Boot & Health** | PASS | `GET /api/v1/health` returned `200 {"success":true,"data":{"status":"ok"}}` on port `5000`. |
| **Step 1: Existing Tests** | PASS | `npx tsx --test src/modules/courses/courses.routes.test.ts` — 1 passed, 0 failed. |
| **Step 1: CORS (`http://localhost:5173`)** | PASS | `OPTIONS` (204) & `GET` (200) both returned `Access-Control-Allow-Origin: http://localhost:5173` and `Access-Control-Allow-Credentials: true`. |
| **Step 2: Refresh Cookie & `trust proxy`** | PASS | `auth.routes.ts` sets `httpOnly: true`, `secure: prod`, `sameSite: prod ? 'none' : 'lax'`, `path: '/api/v1/auth'`; `app.set('trust proxy', 1)` is set in `app.ts`. |
| **Step 2: `POST /auth/refresh` (missing token)** | PASS | Returned `401 {"success":false,"error":{"code":"UNAUTHENTICATED","message":"Please log in."}}`. |
| **Step 2: Rate Limits** | PASS | `rateLimit.ts`: `loginLimiter` (20/15m), `otpLimiter` (10/15m), `registerLimiter` (20/1h), `aiLimiter` (10m window) — won't block normal manual testing. |
| **Step 2: Socket.IO** | PASS | `sockets/index.ts` configures `cors: { origin: env.CLIENT_URL, credentials: true }` and authenticates via `socket.handshake.auth?.token`. |
| **Step 3: `GET /departments`** | PASS | Returned `200` with department list. |
| **Step 3: `GET /notifications`** | PASS | Returned `200` with notifications array and `meta`. |
| **Step 4.11: Faculty 403 on student routes** | PASS | Faculty token received `403` on `/skill-requests`, `/sessions`, and `/conversations`. |
| **Step 4.13: Validation error shape** | PASS | `POST /auth/register/student` missing fields returned `400 {"success":false,"error":{"code":"VALIDATION_ERROR","message":"Invalid input.","details":{"department_id":["Required"],"semester":["Required"]}}}`. |
| **Step 3 & 4: Authenticated Admin / Notes / AI / Skill Exchange** | NOT TESTED | Blocked by seeded admin credentials mismatch (`401` on `/auth/login`). |

---

## E. Real Sample Responses (Redacted)

### `GET /api/v1/health` (200)
```json
{
  "success": true,
  "data": {
    "status": "ok"
  }
}
```

### `POST /api/v1/auth/register/student` — Validation Error (400)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input.",
    "details": {
      "department_id": ["Required"],
      "semester": ["Required"]
    }
  }
}
```

### `POST /api/v1/auth/refresh` — Missing Cookie (401)
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Please log in."
  }
}
```

---

## F. Deployment Notes (Cross-Domain: Vercel + Render)

- **Cookies**: `auth.routes.ts` sets `sameSite: 'none'` and `secure: true` when `NODE_ENV=production`, which is required for cross-domain refresh cookies.
- **Trust Proxy**: `app.set('trust proxy', 1)` is already enabled in `server/src/app.ts` so `express-rate-limit` and `req.secure` work behind Render/Railway proxies.
- **CORS & Socket.IO**: Both `app.ts` and `sockets/index.ts` use `origin: env.CLIENT_URL, credentials: true`. Set `CLIENT_URL` to the exact Vercel frontend URL (no trailing slash).
- **Environment Variables**:
  - Backend (`server/.env`): `NODE_ENV=production`, `CLIENT_URL=https://<your-vercel-app>.vercel.app`, `MONGODB_URI=<redacted>`, `JWT_SECRET=<redacted>`, `JWT_REFRESH_SECRET=<redacted>`.
  - Frontend (`client/.env`): `VITE_API_BASE_URL=https://<your-render-app>.onrender.com/api/v1`.
