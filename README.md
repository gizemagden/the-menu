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
cp .env.example .env   # then set MONGODB_URI
npm install
npm run dev

# Frontend (http://localhost:5173, proxies /api to the backend)
cd frontend
npm install
npm run dev
```

## API

- Base path: `/api/v1` (`/users`, `/menuItems`)
- Swagger UI: http://localhost:4000/api-docs
- Spec: `backend/openapi.yaml`

## Tests

- Frontend: `cd frontend && npm test`
- Backend: none yet

## Working with AI agents

Agent instructions are in `AGENTS.md`. `CLAUDE.md` imports it for Claude Code.
