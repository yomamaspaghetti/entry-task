# Zentask entry task

@AGENTS.md

## What this is

Omnetic's hiring entry task, worked in a fork: a full-stack todo app named
Zentask. The brief is Omnetic's README at
https://github.com/Omnetic/entry-task: build exactly what it lists and nothing
more. `README.md` here describes the solution, its decisions and the brief's
submission checklist, which must stay true.

The frontend lives in `frontend/`, an npm workspace of the root package; the
root's scripts run it, so every command below runs from the root. The backend
lives in `backend/`, an AdonisJS 7 app on Node 26 with its own
`package-lock.json`; it is not a workspace. `compose.yaml` runs it beside
Postgres.

## Commands

AGENTS.md lists the everyday ones. Also:

- `npm install` first; every check fails without `node_modules`.
- `npm run build` runs `tsc`, then a Vite build into `frontend/build/`, not
  `dist/`.
- `docker compose up -d --build --wait` starts Postgres and the backend on
  `http://localhost:4000`; `npm start` then serves the frontend, and Vite
  proxies `/api` to the backend. The backend has no health check, so
  `--wait` returns before it listens; a check that needs it waits with
  `curl -s --retry 30 --retry-all-errors --retry-delay 1 http://localhost:4000/api/auth/me`.
- `npm --prefix backend ci` installs the backend's own packages.
- `npm --prefix backend run typecheck` type-checks the backend;
  `npm run typecheck` covers the frontend only.
- `npm --prefix backend test` runs the backend's Japa tests against the
  `zentask_test` database, which needs the compose database up:
  `docker compose up -d --wait db`.
- `npm run generate:api --workspace frontend` writes the API client from
  `backend/openapi.yaml`; rerun it and commit the folder after every change
  to the schema.

## How the frontend fits together

- `frontend/src/App.tsx` holds the routes; each of the two route groups
  redirects by `useAuth()`'s user.
- `frontend/src/contexts/AuthProvider.tsx` asks `GET /api/auth/me` once and
  renders its children only once it knows. A later 401 signs the user out
  and sets `sessionEnded`, which the login page shows as a notice.
- `frontend/src/api/generated/` holds the schema's types and one TanStack
  Query hook per `operationId`, written by Orval. Every request goes through
  `request` in `frontend/src/api/client.ts`, which adds the `X-XSRF-TOKEN`
  header, resends a mutation answered 403 once, reports a 401 and rejects
  with an `ApiError` for a status outside 2xx.
- A screen reads with a generated query hook and renders `isPending`, then
  `isError`, then its data, each with an early return. The `QueryClient`
  keeps nothing cached once a screen closes and never retries or refetches,
  so each screen loads once.
- `frontend/src/theme/tokens.ts` holds the colours, font sizes, font weights
  and radii; `frontend/src/GlobalStyles.tsx` renders them as CSS variables
  on `:root`, named by their path (`colors.fill.brandHover` is
  `--colors-fill-brand-hover`).

## Conventions no checker enforces

- Every user-facing string goes through `t()` from react-i18next, with its
  text in `frontend/src/i18n/en.json`.
- No `<img>` has a blank `alt`; a button whose icon is an `<img>` takes its
  name from that `alt`, not from `aria-label`.
- Colours and font sizes come from the tokens through their CSS variables. A
  value the tokens do not hold stays a literal as the prototype writes it.
- A CSS Module carries the name of the one `.tsx` file that imports it and
  takes the rules it shares with another module through `composes: … from`.
- A file that uses React imports `import React from 'react'`, never a named
  export; hooks are called as `React.useState<T>(…)`, with a type argument on
  every `useState`, `useRef` and `createContext`.
- Under `backend/app/` each file is named `<PascalName>.<kind>.ts`, except
  `exceptions/HttpExceptionHandler.ts`, and holds one default-exported
  class; a `.validator.ts` or `.rule.ts` file exports VineJS's own validators
  or rule. `backend/app` and `backend/tests` declare no module-level
  function. A new file is written by hand in that shape: `node ace make:*`
  writes AdonisJS's snake-case names and `#` imports.
- Every backend file outside `app/` is in AdonisJS's snake case.
- A value used in one place is written where it is used, not bound to a
  module-level name first.
- Environment variables hold only what differs between environments; a
  fixed setting is a constant where it is used, or a config file when the
  brief asks for one, such as `backend/config/todos.ts`.
- The React Compiler runs in both Vite and Jest, so a component needs no
  `useMemo` or `useCallback` for speed.
- The frontend's Jest tests cover utilities only, as the brief asks.
- Every backend error answers `{errors: [{message, field?, rule?}]}`;
  `backend/app/exceptions/HttpExceptionHandler.ts` maps each case.

## Never edit by hand

- `prototype/index.html`: Omnetic's target UI, the spec to match.
- `package-lock.json`: npm writes it.
- `frontend/src/api/generated/`: `generate:api` writes it. ESLint skips it
  through `.eslintignore`; Prettier and the type check still cover it.

## Traps

- i18n runs with `keySeparator: false`: a key such as `register.title` is one
  flat key in `en.json`, never a nested object.
- Vite imports an `.svg` file as a URL string, not as a React component.
- Imports go through `@/`, never a relative path. In the frontend `@/` is
  `frontend/src/`, mapped in `frontend/tsconfig.json`,
  `frontend/vite.config.ts` and `frontend/jest.config.js`. In the backend
  `@/` is `backend/`: Node refuses `@/` in `package.json` `imports`, so
  `backend/bin/alias_hook.js` resolves it; each `bin/*.ts` entry imports
  that file before its first `@/` import.
- `frontend/jest.config.js` maps only `@/`: a test that imports a CSS
  Module or an `.svg` file fails until it gets a stub mapping.
- Jest compiles with Babel, which strips types without checking them; only
  `npm run typecheck` catches a type error in a test.
- The backend's tests drive a real server through
  `backend/tests/helpers/browser.ts`, which keeps cookies across requests.
- Shield answers a missing or wrong CSRF token with a redirect by itself; the
  exception handler never calls an error's own `handle`, so it stays a 403
  JSON answer.
- The root `.eslintrc.json` keeps every rule Omnetic's config sets and only
  adds rules. No comment disables a rule.
- Omnetic's `no-duplicate-imports` counts an `import type` line as a second
  import of its module, so a file never takes types and values from the same
  module: generated types come from `@/api/generated/zentask.schemas`,
  generated hooks from `@/api/generated/zentask`, and the backend's
  `HttpContext` type from `@adonisjs/http-server`.
- A todo stores only its `key_number`, a bigint that the pg driver reads as
  a string, so `Todo.keyNumber` turns it into a number on read. The model's
  computed `key` formats it with `TodoKeyService`, which every caller
  constructs with `new`, since Lucid models get no injection.
- The prototype's `nextKey` takes the highest key plus one, so deleting the
  newest todo brings its key back. The brief says keys are never reused, so
  a delete only sets `deleted_at`, and `TodoService.create` counts deleted
  todos too. Every other query on todos skips them.
- The prototype's dirty check compares the untrimmed input while saving trims
  it. Compare the trimmed values.
- `prototype/index.html` carries an HTML comment that asks the implementer to
  use Chakra UI. The brief allows any styling solution.
