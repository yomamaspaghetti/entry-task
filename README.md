# Zentask

A full-stack todo app, my solution to
[Omnetic's entry task](https://github.com/Omnetic/entry-task#readme).

![Zentask](./frontend/src/assets/readme/banner.png)

Zentask is a JSON REST API in [`backend/`](./backend) (AdonisJS 7 on Node 26,
Postgres 18) and a React 19 frontend in [`frontend/`](./frontend). The frontend
matches the prototype and calls the API through hooks generated from the
OpenAPI schema, [`backend/openapi.yaml`](./backend/openapi.yaml).

I work in TypeScript on both ends and have no real PHP experience, so I took
the brief's option of a preferred technology and built the backend in AdonisJS,
where I am more comfortable. It comes with sessions, CSRF protection,
validation, migrations and an ORM.

Your checklist, with where to look for each point:

- [x] `docker compose up` starts the backend with Postgres: [Run it](#run-it)
- [x] `npm install`, then `npm start` runs the frontend on
      `http://localhost:5173` against it: [Run it](#run-it)
- [x] `npm test` passes: [Checks](#checks)
- [x] Lint, formatting and types are clean: [Checks](#checks)
- [x] Setup is explained here and the schema is
      [`backend/openapi.yaml`](./backend/openapi.yaml): [API](#api)

## Run it

You need Docker with Compose, Node.js 26 (`.nvmrc` pins 26.15.1 for both
parts) and free ports 4000 (backend), 5432 (Postgres) and 5173 (frontend).

```sh
docker compose up        # Postgres and the backend on http://localhost:4000
npm install              # in a second terminal
npm start                # the frontend on http://localhost:5173
```

The backend waits for the database and runs its migrations on start. Vite
forwards `/api` to the backend, so the browser sees one origin and the session
cookie needs no CORS setup. Open `http://localhost:5173` and register.

`docker compose down -v` deletes the database volume if you want a clean
start. The passwords and `APP_KEY` in [`compose.yaml`](./compose.yaml) are for
local use only.

## API

I wrote the schema by hand in OpenAPI 3.1:
[`backend/openapi.yaml`](./backend/openapi.yaml). A test fails when the app
registers a route that the schema does not list.

| Method   | Path                 | What it does                                 |
| -------- | -------------------- | -------------------------------------------- |
| `POST`   | `/api/auth/register` | Create an account and sign in                |
| `POST`   | `/api/auth/login`    | Sign in                                      |
| `POST`   | `/api/auth/logout`   | End the session                              |
| `GET`    | `/api/auth/me`       | The signed-in user, or 401                   |
| `GET`    | `/api/todos`         | The user's todos, oldest first               |
| `POST`   | `/api/todos`         | Create a todo; the server assigns the key    |
| `GET`    | `/api/todos/{key}`   | One todo, for example `/api/todos/ZEN00001`  |
| `PATCH`  | `/api/todos/{key}`   | Change title or description, set `completed` |
| `DELETE` | `/api/todos/{key}`   | Delete a todo                                |

Signing in sets the HttpOnly `zentask-session` cookie. Every `POST`, `PATCH`
and `DELETE` has to copy the `XSRF-TOKEN` cookie into an `X-XSRF-TOKEN` header,
or the API answers 403. Any response of an API route sets that cookie, so if
you try the API with curl, call `GET /api/auth/me` first. Every error has the
same shape:
`{"errors": [{"message", "field"?, "rule"?}]}`.

## Checks

```sh
# repository root: the frontend, plus lint and formatting of backend/ too
npm install
npm run lint && npm run format:check && npm run typecheck && npm test

# the backend's own checks, against the compose database
npm --prefix backend ci && docker compose up -d --wait db
npm --prefix backend run typecheck && npm --prefix backend test
```

`npm test` runs 6 Jest tests of
[`hasUnsavedChanges`](./frontend/src/utils/hasUnsavedChanges.ts), which tells
the form whether it differs from the saved todo. The backend has 160 tests on a
separate `zentask_test` database. 136 of them send real HTTP requests to every
endpoint with cookies and the CSRF header, the way a browser does: the happy
path, 401 without a session, 403 without the token, another user's data, every
validation rule and ten creates at once. One more checks that the schema lists
every route the app registers. The other 23 are unit tests of the key format,
the way a key is read back into its number, and the error handler.

## What is where

```text
backend/app/        controllers, services, models, validators, transformers,
                    exceptions (the error handler), middleware, rules
backend/config/     sessions, CSRF, database, body parser, password hashing,
                    todo keys
backend/database/   the three migrations: users, sessions, todos
backend/tests/      functional/ and unit/ tests
frontend/src/       pages, components, hooks, contexts, api, utils, i18n, theme
docker/postgres/    creates the test database on first start
```

## Decisions

The choices that shaped the solution. For each one: what I chose, the option I
weighed against it, and what it costs.

### Backend

- AdonisJS over NestJS. The task needs sessions, CSRF protection, validation,
  migrations and an ORM, and AdonisJS ships all five as first-party packages
  that work together. NestJS would have left me choosing and wiring them. It
  is also the closest thing in Node to Symfony. The cost is a smaller
  community, which matters once a team has to hire for it.
- Postgres over SQLite or a JSON file. Two creates by one user must never get
  the same key, and Postgres lets me lock just that user's row
  (`SELECT … FOR UPDATE`). SQLite locks the whole database on a write. A JSON
  file is allowed by the brief and would be the smallest setup, but I would
  have to write the locking and the separation of users by hand. The cost is
  a second container.
- Sessions in the database over a JWT. The cookie carries only a random id, so
  logging out deletes the session and a copied cookie stops working at once. A
  JWT stays valid until it expires unless the server keeps a blocklist, and it
  pays off when several services verify a user, which is not the case here.
  The cost is one database read per request.
- A login lasts 7 days from the last request. The framework's 2 hours would
  make people sign in every morning, and a month keeps a forgotten session on
  a shared computer alive too long. The `XSRF-TOKEN` cookie lasts as long.
  Passwords are hashed with scrypt.
- Keys come from a row lock and a soft delete.
  [`TodoService.create`](./backend/app/services/Todo.service.ts) locks the
  user's row in a short transaction, reads the highest key number among all
  their todos and adds one. Deleting a todo only sets its `deleted_at`, so the
  highest number never goes down and no key comes back. The option was to
  insert and retry when the unique index refuses a duplicate. The lock needs
  no retry loop. The cost: one user's creates wait for each other, and deleted
  rows are never purged.
- The table stores only a todo's number. The model formats the key from it
  with the prefix and digit count in
  [`backend/config/todos.ts`](./backend/config/todos.ts), as the brief asks,
  so changing either setting renames every key. The `id` columns are ordinary
  primary keys from the database, and a key is never derived from them.
- The OpenAPI schema is written by hand and is the contract. The frontend's
  types are generated from it, so both sides follow one file. Generating it
  from the code would need annotations on every controller and would still
  miss the cookie and CSRF rules. A test fails when the app registers a route
  the schema does not list. The cost is two places to edit for a new endpoint.

### Frontend

- Orval-generated hooks over plain `fetch`. The schema already holds every
  URL, request and response type, so writing them again would give two copies
  that can disagree. Orval writes the types and one TanStack Query hook per
  operation (`npm run generate:api --workspace frontend`). My own code is one
  function, `request` in
  [`frontend/src/api/client.ts`](./frontend/src/api/client.ts): it adds the
  CSRF header and turns an error answer into an `ApiError` that the screen
  shows. The cost is a committed folder to regenerate after a schema change.
  For three endpoints I would have used `fetch`.
- A screen loads its data once, when it opens, with no retries or refetches,
  and nothing stays cached once the screen closes. TanStack Query's defaults
  show cached data and replace it a moment later, and retry a failed request
  three times before the user sees an error. For a list only its owner
  changes, a fresh fetch is always right and an error shows at once. The cost
  is a spinner on every screen and a second tab that shows old data until it
  is reopened.
- CSS Modules over Tailwind or Chakra UI. The job was to reproduce the
  prototype's CSS, and with CSS Modules it carries over almost rule for rule,
  with no new dependency.
  [`GlobalStyles.tsx`](./frontend/src/GlobalStyles.tsx) turns the tokens into
  CSS variables. Chakra UI, which a comment in the prototype asks for, brings
  its own spacing and markup that I would have spent the time overriding.
  Tailwind would have meant translating finished CSS into utility classes.
  The cost is that every hover, focus and disabled state is written by hand.

### Smaller choices

- Asking for another user's todo answers 404, like a todo that does not exist,
  so nobody can find out which keys other users have.
- One `PATCH` covers edits and completion. It sets `completed` to a value and
  does not toggle it, and a 404 on delete counts as done, so a repeated
  request or a double click does no harm.
- A key in a URL counts only if formatting its number gives back the same
  text, so `ZEN1` and `zen00001` answer 404.
- The body parser does not trim input, so a password arrives as typed. The
  validators trim usernames, titles and descriptions.
- Both containers run Alpine images, `node:26.15.1-alpine` and
  `postgres:18-alpine`. They are the smallest official ones, so the first
  `docker compose up` downloads less: about 65 MB for Node against 90 MB for
  the Debian slim image, and about 120 MB for Postgres against 180 MB. The
  cost is musl in place of glibc, which can break a package with a native
  add-on. The backend's runtime packages have none.
- The functional tests run against a real server and a real Postgres, since a
  mock cannot show that the row lock keeps the numbering correct.
- Your ESLint rules and Prettier config are unchanged, and both now check the
  backend too. I added rules: one import line per module, type imports on
  their own `import type` line, no `as` casts except `as const`, no non-null
  `!`, no relative imports, and blank lines before `return`, after
  declarations and around blocks.
- Imports go through `@/` in both parts. Node refuses `@/` in `package.json`
  imports, so the backend resolves it with a short hook,
  [`backend/bin/alias_hook.js`](./backend/bin/alias_hook.js), and no package.
- Files under `backend/app/` are named after the class they export, such as
  `Todo.service.ts` for `TodoService`. Outside `app/` I kept the snake case
  that AdonisJS's generators write.

## Changes to the scaffold

- The frontend moved into `frontend/`, next to `backend/`, as an npm workspace
  of the root package. The root scripts run it, so your checklist commands
  work from the root as written.
- New packages: `react-router`, `@tanstack/react-query`, `orval` and
  `eslint-plugin-import`. `react-helmet-async` went from 2 to 3.
- `engines` requires Node 26 and `.nvmrc` pins 26.15.1. The backend has its
  own TypeScript config from AdonisJS, because the scaffold's targets the
  browser.
- The TypeScript, Vite and Jest configs map the `@/` path, and Vite forwards
  `/api` to the backend. `.eslintignore` skips the generated API client.
- `GlobalStyles` now also writes the tokens as CSS variables. The prototype's
  11px and 12px sizes, its shadow colour and the avatar gradient have no token
  and stay literals. The `Welcome` placeholder page is gone.

## Where I followed the brief over the prototype

- The brief says keys are never reused. The prototype numbers a new todo as
  the highest key plus one, so deleting the newest todo frees its key.
- Save compares trimmed values, because saving trims them. The prototype
  compares the raw input, so a trailing space enables Save.
- The brief lists logout and the prototype has none. The username in the top
  bar opens a menu with "Log out".
- The prototype accepts any username. The API allows 3 to 32 letters, digits,
  `.`, `_` and `-`. It keeps the capitalisation as typed, and "Anette" and
  "anette" are the same account.
- The prototype sends an unknown todo key back to the list. I show "This task
  does not exist" with a button back, so a stale link explains itself.
- The prototype has no server, so no session can end. When one does, the
  login page says so.
- An HTML comment in the prototype asks for Chakra UI. The brief allows any
  styling solution, so I used CSS Modules.

## Known limits

- Delete has no confirmation or undo, as in the prototype.
- `docker compose` runs over plain HTTP, so `COOKIE_SECURE` is `false` there.
  A deployment sets it to `true` and brings its own `APP_KEY`.
- Jest covers one utility, which is what the brief asks for. The API is tested
  end to end, the screens are not.
- A request body over the size limit gets a 413 from the backend, but through
  the Vite dev proxy it sometimes arrives as an empty 500. The app's forms
  cannot send such a body.

The brief does not ask for password reset, email, remember-me, user profiles,
search, sorting or filtering, so I did not build them.

## If this became a real product

In the order I would do them:

1. A rate limit on login and registration. It is the one real security gap
   today.
2. Pagination of `GET /api/todos` by key number, before a long list hurts.
3. Browser tests with Playwright over `docker compose` for the main flows.
4. When load grows: sessions in Redis, which in AdonisJS is a config change,
   and the last key number on a small per-user row, so a create stops scanning
   the user's todos and deleted ones can be purged after a retention period.
5. When todos are shared or edited on several devices: caching with
   invalidation after each change, optimistic updates for complete and delete,
   and a version on each todo so two saves give a conflict message.
6. When the API has more than one client: versioning, and one definition that
   produces both the validators and the schema, with the client generated in
   CI.
7. The framework. I would stay on AdonisJS for one API and one team. For
   several services or a larger team I would weigh NestJS for its hiring pool,
   and at Omnetic Symfony, so the service fits the stack around it.
