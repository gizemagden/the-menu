# AGENTS.md

## 1. System Overview & Tech Stack

- **Purpose:** "The Menu" is a full-stack web app for managing users and restaurant menu items.
- **Stack:**
  - `backend/`: Node.js (ES modules), Express 5, MongoDB via Mongoose; API documented with OpenAPI (`backend/openapi.yaml`) and served by Swagger UI at `/api-docs`.
  - `frontend/`: React 19, TypeScript, Vite, Tailwind CSS, React Router.

## 2. Essential Commands

Run each command from inside `backend/` or `frontend/`. The repo root has no `package.json`.

- **Install:** `npm install`
- **Run:**
  - Backend: `npm run dev` (nodemon), or `npm start`
  - Frontend: `npm run dev`
- **Build (frontend):** `npm run build`
- **Lint (frontend):** `npm run lint` (oxlint)
- **Test (frontend):** `npm test` (Vitest + React Testing Library, jsdom). Use `npm run test:watch` for watch mode.
- **Test (backend):** No tests yet.

## 3. Strict Guardrails & Constraints

- **CRITICAL:** NEVER read, modify, or expose the `.env` file or any secret environment variables. Always rely on mock values or ask the user for configuration details if needed.
- **Config:** `backend/.env.example` lists the required variables with placeholder values. Use it to learn the config shape.

## 4. API Contract

- `backend/openapi.yaml` is the source of truth for endpoints and request/response shapes.
- All routes are under `/api/v1`. The Vite dev server proxies `/api` to `http://localhost:4000`.
- Any endpoint change MUST update `backend/openapi.yaml` and the matching client in `frontend/src/api.ts` in the same change.

## 5. Code Conventions

- **Backend:**
  - ES modules only. Include the `.js` extension in relative imports.
  - New endpoint flow: route in `src/routes/<name>.route.js` → handler in `src/controllers/<name>.controller.js` → schema in `src/models/<name>.model.js`. Mount routers in `src/app.js`.
  - Controllers return JSON with a `message` field on errors and use matching HTTP status codes (400, 404, 409, 500).
- **Frontend:**
  - Call the backend only through `frontend/src/api.ts`. Never call `fetch` directly in components.
  - Shared types live in `frontend/src/types.ts`.
  - Style with Tailwind utility classes. Do not add new CSS files.
  - Put tests next to the file they cover as `*.test.ts` / `*.test.tsx`.
  - After changes, run `npm run lint`, `npm test`, and `npm run build`.
