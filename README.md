# The Menu

Full-stack web app for managing users and restaurant menu items. Work in progress.

## Stack

- `backend/`: Node.js, Express 5, MongoDB (Mongoose)
- `frontend/`: React 19, TypeScript, Vite, Tailwind CSS, React Router

## Getting started

Requires Node.js and a running MongoDB instance.

```bash
# Backend (http://localhost:4000)
cd backend
cp .env.example .env   # then fill it in, see Configuration below
npm install
npm run dev

# Frontend (http://localhost:5173, proxies /api to the backend)
cd frontend
npm install
npm run dev
```

## Configuration

`backend/.env.example` lists every variable. Besides `MONGODB_URI`, `PORT` and `ALLOWED_ORIGINS`:

- `JWT_ACCESS_SECRET`: at least 32 random bytes. Generate one with `openssl rand -base64 48`.
- `JWT_ISSUER`, `JWT_AUDIENCE`: any fixed strings, for example `the-menu` and `the-menu-web`.
- `NODE_ENV`: set to `production` in production. Only then is the refresh cookie `Secure` (HTTPS only).
- `TRUST_PROXY`: leave empty unless the backend runs behind a reverse proxy or load balancer. Then set it to the number of proxy hops in front of it (usually `1`), so rate limits count each client's IP rather than the proxy's. Only a whole number is accepted; anything else (such as `true`) stops the server at boot.

## Upgrading from the pre-JWT version

Do these once before running this version against an existing setup.

1. **Add the new env vars.** An older `backend/.env` lacks `JWT_ACCESS_SECRET`, `JWT_ISSUER` and `JWT_AUDIENCE`, and the server will not boot without them. Add them as described under Configuration (and `NODE_ENV=production` in production).
2. **Clean up the dev database.** Menu items now belong to a user. The old unique index on `name` makes user B get a 409 when creating an item named like one of user A's, and items saved before this version have no owner: they are invisible but still hold their names. The commands below are for your **dev** database only. Run them yourself in `mongosh` connected to that database, and never against data you need:

   ```js
   db.menuitems.dropIndex("name_1")
   db.menuitems.deleteMany({ owner: { $exists: false } })
   // or start fresh: db.menuitems.drop()
   ```

3. **Production indexes.** Mongoose creates the new indexes on startup but never drops old ones. In production, drop `name_1` with a planned migration (or run `MenuItem.syncIndexes()` once from a maintenance script) and decide what to do with ownerless items before deploying. Take a backup first.

## API

- Base path: `/api/v1` (`/auth`, `/users`, `/menuItems`)
- Swagger UI: http://localhost:4000/api-docs
- Spec: `backend/openapi.yaml`

## Tests

- Frontend: `cd frontend && npm test`
- Backend: `cd backend && npm test`

## Working with AI agents

Agent instructions are in `AGENTS.md`. `CLAUDE.md` imports it for Claude Code.
