# JWT authentication design

Status: approved by the user on 2026-11-19. Committed on branch `feat/jwt-auth`.

## Intent and why

The API has no real sessions. `POST /users/login` returns a user object, nothing
on `/menuItems/*` checks the caller, and the frontend trusts a user object in
`localStorage`. Anyone who can reach the API can read or delete any item. This is
the top-priority gap in `docs/backend-requirements.md` §6. The user wants the
industry-standard mechanism for a SPA plus own API.

## Goals

- Authenticated access to all `menuItems` routes; unauthenticated callers get 401.
- Every item belongs to an owner; users only see and change their own items.
- Stolen tokens are short-lived and theft is detectable.
- Real logout (server-side revocation).
- Frontend restores the session on load without trusting `localStorage`.

## Non-goals

- Forgot/reset password, change email/password, email provider (§6 later bullets).
- Business profile, public menu, themes, uploads.
- Social login, MFA, roles/permissions beyond "owner".
- Migrating existing items: dev data is disposable and will be wiped.

## Anti-goals

- No token in `localStorage`/`sessionStorage`.
- No long-lived JWT that cannot be revoked.
- No login response that reveals whether an email exists.

## Constraints

- `AGENTS.md`: any endpoint change updates `backend/openapi.yaml` and
  `frontend/src/api.ts` in the same change. Backend is ES modules with `.js`
  import extensions. Route -> controller -> model flow. Errors return `{ message }`.
- Never read or edit `backend/.env`; add placeholder-only entries to `.env.example`.
- Frontend calls the backend only through `api.ts`; no new CSS files.
- The user wants to be asked before adding backend packages, tests, or running
  scripts. Packages and backend tests are approved for this work: `jose`,
  `cookie-parser`, `express-rate-limit`, `helmet`, plus a backend test setup.
- The Vite dev server proxies `/api` to `localhost:4000`, so dev is same-origin.

## Approaches considered

- A. Single long-lived JWT in `localStorage`. Simple, but XSS-exposed and not
  revocable. Rejected.
- B. Access JWT in an httpOnly cookie only. XSS-safe but needs CSRF protection on
  every write, and a long expiry brings back revocation problems. Rejected.
- C. Short-lived access JWT plus rotating refresh token in an httpOnly cookie.
  More parts, but the standard SPA pattern (OAuth 2.0 BCP, OWASP). **Chosen by the
  user.**

## Design (approach C)

### Access token
- JWT signed with `jose`, HS256, secret from `JWT_ACCESS_SECRET` (at least 32 random bytes).
- Claims: `sub` (user id), `iss`, `aud`, `iat`, `exp`. Lifetime 15 minutes.
- Verify pins the algorithm, issuer and audience.
- Sent as `Authorization: Bearer <token>`. The frontend keeps it in memory only.

### Refresh token
- Opaque random 256-bit value (not a JWT). Only its SHA-256 hash is stored.
- New `RefreshToken` model: `userId`, `tokenHash` (unique), `familyId`,
  `expiresAt` (TTL index), `usedAt`, `revokedAt`, `createdAt`.
- Lifetime 7 days. Rotated on every refresh: the old token is marked used, a new
  one is issued in the same family.
- Reuse detection: presenting an already-used token revokes the whole family and
  returns 401.
- Cookie: httpOnly, `Secure` in production, `SameSite=Strict`, `Path=/api/v1/auth`.

### Endpoints (under `/api/v1`)
| Method | Path | Behaviour |
|---|---|---|
| POST | `/users/create` | Unchanged (add password length checks). |
| POST | `/auth/login` | Verify credentials. Returns `{ message, user, accessToken }` and sets the refresh cookie. Generic "Invalid credentials" on any failure (400 or 401, one choice for both). |
| POST | `/auth/refresh` | Cookie only. Rotates, returns `{ accessToken, user }`. 401 if missing, expired, revoked or reused. |
| POST | `/auth/logout` | Revokes the family for the presented refresh cookie, clears the cookie. Always 200. |
| GET | `/users/me` | `requireAuth`. Returns the current user. |

`/users/login` and `/users/logout` are removed (replaced by `/auth/*`). The old
`/users/logout` took an unauthenticated email and did nothing.

### Authorization
- `requireAuth` middleware: reads the bearer token, verifies it, loads `req.userId`;
  401 with `{ message }` otherwise.
- Applied to all `menuItems` routes.
- `MenuItem.owner` (ObjectId ref User, required, indexed). Every query filters by
  `owner`. A non-owner id returns 404, not 403.
- Replace the global `unique: true` on `name` with a compound unique index on
  `(owner, name, type)` (matches §7 of backend-requirements).

### Hardening
- `helmet`; CORS with `credentials: true` and origins from `ALLOWED_ORIGINS`
  (default the two dev origins).
- `express-rate-limit` on `/auth/login` and `/auth/refresh`.
- Password length 8 to 128 on signup. bcrypt already hashes passwords.
- `cookie-parser` for the refresh cookie.
- Missing `JWT_ACCESS_SECRET` or a secret under 32 bytes stops the server at boot.
- `.env.example` gains: `JWT_ACCESS_SECRET=`, `JWT_ISSUER=`, `JWT_AUDIENCE=`,
  `ALLOWED_ORIGINS=` (placeholders only).

### Frontend
- `api.ts`: module-level in-memory access token; attach `Authorization`;
  `credentials: "include"` for `/auth/*`; on 401, one shared (single-flight)
  refresh then retry once; if refresh fails, clear the session and notify the
  auth context.
- `auth.tsx`: on mount call `/auth/refresh` to restore the session (with a
  loading state so routes do not flash to login); drop `SESSION_KEY` and every
  `localStorage` user read/write.
- `types.ts`: unchanged `User`; add the auth response types in `api.ts`.
- Storybook: update `.storybook/msw-handlers.ts` and the seeded signed-in user in
  `.storybook/preview.tsx` to the new flow.
- Route guards and any page that reads `useAuth()` keep working through the same
  context API (`user`, `login`, `signup`, `logout`) plus a `loading` flag.

### Testing
- Backend (new, approved): token sign/verify (wrong alg, expired, wrong issuer),
  refresh rotation, reuse detection revoking the family, logout revocation,
  `requireAuth` 401s, owner scoping (user B cannot read or edit user A's item).
- Frontend: Vitest for the single-flight refresh and 401 retry in `api.ts`, and
  for the `AuthProvider` restore flow.
- Run `npm run lint`, `npm test`, `npm run build` in `frontend/` after changes.

## Phases
1. Token and refresh infrastructure (models, jose helpers, `/auth/*`, config).
2. Protect routes and scope items to owners (+ `openapi.yaml`).
3. Frontend session handling (`api.ts`, `auth.tsx`, Storybook mocks).
4. Hardening, docs update (`backend-requirements.md` §6), tests.

## Left to the builder
- File layout of helpers (suggested: `src/utils/jwt.js`, `src/middleware/auth.middleware.js`,
  `src/models/refreshToken.model.js`, `src/controllers/auth.controller.js`,
  `src/routes/auth.route.js`).
- Exact rate-limit numbers (suggest 10 login attempts per 15 minutes per IP).
- Backend test runner (suggest Node's built-in `node:test` with supertest and
  an in-memory MongoDB, or Vitest to match the frontend).
- Whether the status for failed login is 400 or 401 (suggest 401; update openapi).
