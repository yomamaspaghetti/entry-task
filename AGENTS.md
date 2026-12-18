# AGENTS.md

Guide for AI coding agents working in this repository.

## Project

Hiring entry task: candidates build a full-stack todo app ("Zentask"). This repo ships a frontend scaffold (React 19 + Vite + TypeScript, Jest installed) and a clickable prototype with mocked data. The candidate builds the backend (PHP strongly advised, Node/TypeScript acceptable). It must start with `docker compose up`, use cookie-based auth, and ship an OpenAPI schema. The candidate then builds the frontend against their own API, matching the prototype.

## Structure

- `frontend/` - the React + TypeScript frontend, an npm workspace of the root package
- `frontend/src/` - frontend source
- `frontend/src/theme/tokens.ts` - design tokens (colors, typography)
- `backend/` - the AdonisJS backend, with its own `package-lock.json`; `compose.yaml` runs it beside Postgres
- `prototype/index.html` - clickable prototype with mocked data; the target UI
- `README.md` - the solution notes and the submission checklist

## Commands

Run them from the repository root.

- `npm start` - run the frontend's dev server (Vite, http://localhost:5173)
- `npm test` - run the frontend's unit tests (Jest)
- `npm run lint` - eslint over the whole repository, check only
- `npm run format:check` - prettier over the whole repository, check only
- `npm run eslint` - lint (auto-fixes)
- `npm run prettify` - format with Prettier (writes files)
- `npm run typecheck` - the frontend's TypeScript check, no emit

Code must pass eslint, prettier and typecheck:
`npm run lint && npm run format:check && npm run typecheck && npm test`

## Links

- [README.md](./README.md)
- [prototype/index.html](./prototype/index.html)

## Before you start

- Read README.md
- Read prototype/index.html
