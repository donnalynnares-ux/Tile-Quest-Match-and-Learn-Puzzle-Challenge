# [Tile Quest Match and Learn Puzzle Challenge*] API

[![Check](https://github.com/donnalynnares-ux/Tile-Quest-Match-and-Learn-Puzzle-Challenge/actions/workflows/check.yml/badge.svg)](https://github.com/donnalynnares-ux/Tile-Quest-Match-and-Learn-Puzzle-Challenge/actions/workflows/check.yml)

Backend API for **Tile Quest Match and Learn Puzzle Challenge**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Donnalyn Nares (donnalynnares-ux), BSCS 3-1 
- Group and game concept: Group 4 Tile Quest: Match and Learn- Puzzle Challenge is an educational game where players match the required tiles, complete puzzles, and answer quizzes to pass and each level. Players earn points and advance to higher levels while improving their memory, focus, and knowledge.

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone [repository-url]
cd [folder-name]
npm install
```

Copy `.env.example` to `.env`, then set your PostgreSQL password and replace
`JWT_SECRET` with a randomly generated secret (at least 64 characters). Set
`CORS_ORIGINS` to the exact comma-separated browser origins that may call the API.
Never use the example secret in production.

Generate a local JWT secret with:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| DATABASE_URL | (unset locally) | Optional PostgreSQL connection URL; when set, it replaces the five `DB_*` connection settings. |
| DB_SSL | false | Set to `true` when the PostgreSQL provider requires SSL. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (random, 64+ characters) | Secret used to sign login tokens. Keep it private and rotate it deliberately. |
| JWT_EXPIRES_IN | 1h | How long a login token remains valid. |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated exact browser origins allowed by CORS. |

## Demo accounts

The local demo accounts share the password `Aklat-Demo-2026`. They are for
development and automated checks only; do not use these credentials in production.

| School ID | Role | Account |
|---|---|---|
| 2099-0001 | PLAYER | Alex Player |
| 2099-0002 | PLAYER | Sam Player |
| 2099-0003 | HOST | Ben Castro |
| 2099-0004 | PLAYER | Jordan Player |
| 2099-0005 | ADMIN | Demo Administrator |

New registrations always create a `PLAYER`. An administrator can promote accounts
to `HOST` or change their role through the admin-only `/users` endpoints. The
password hash is stored in the database; it is never returned by the API.

## Endpoints

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| POST | /auth/register | Register with school ID, name, email and password; role is always PLAYER | 201 |
| POST | /auth/login | Exchange school ID and password for a signed bearer token | 200 |
| GET | /auth/me | Read the account associated with a bearer token | 200 (401 without a valid token) |
| GET | /users | List accounts (ADMIN only) | 200 (401 unauthenticated, 403 non-admin) |
| PATCH | /users/{id}/role | Change an account role (ADMIN only; cannot change your own role) | 200 (409 for self-change) |
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |
| POST | /sessions | Create a game using a question set | 201 |
| PATCH | /sessions/{code} | Start/close a game or advance exactly one question (HOST/ADMIN) | 200 (409 for invalid progression) |
| POST | /sessions/{code}/players | Join a game with a nickname | 201 (200 when rejoining) |
| GET | /sessions/{code}/question | Read the current question and choices without correctness data | 200 |
| POST | /sessions/{code}/answers | Submit only `question_id` and `choice_id`; score is server-calculated | 201 (409 for a duplicate or out-of-order answer) |
| GET | /sessions/{code}/leaderboard?limit=10 | Read the ranked players; ties share a rank | 200 |

Send login tokens in `Authorization: Bearer <token>`. JWT payloads are signed,
not encrypted. Passwords are checked with bcrypt; login failures intentionally
use the same 401 response for an unknown school ID and a wrong password.

## What "completed" means in my game

A game uses the question set chosen when its host creates the session. Questions are served in ascending `question_id` order. Starting a session sets its current position to 1; the host can advance by exactly one position after each question.

The server stores when each question starts and calculates answer time itself. The answer request contains only `question_id` and `choice_id`; client-supplied correctness, time, or points are rejected. A correct answer submitted within the 20-second limit earns `round(1000 × (1 − elapsed_seconds / (2 × 20)))` points. A wrong or late answer earns 0. Each player may answer each question once, enforced by a database unique constraint; duplicate answers return 409 and cannot award points twice. Tied leaderboard scores share a rank (for example, 1, 2, 2, 4).

A player is marked `completed = true` in `/results` only when every question in that session's selected set has a correct answer from that player. Wrong or late answers do not count toward completion.

## Tables

The API uses `users`, `question_sets`, `questions`, `choices`, `game_sessions`, `players`, and `answers` for accounts, hosted games, and Hub results. The original `Admins`, `Players`, `Levels`, `Puzzles`, `Questions`, and `Game_Progresses` tables hold the earlier standalone puzzle demo data.

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm test | Runs the Jest and Supertest suites |
| npm run test:coverage | Runs the Jest and Supertest suites and reports line coverage |
| npm run check | Runs the same automatic check that GitHub runs after every push |

`npm run check` rebuilds its configured database from scratch. Point `DB_NAME` at a disposable database before running it if you need to preserve local data.
Tests reject `DATABASE_URL` in test mode to avoid rebuilding a hosted database; use a disposable local `DB_*` database for tests.

## Automated tests

`npm test` runs the unit and HTTP tests serially. `npm run test:coverage` also
reports coverage and enforces at least 60% line coverage. Jest creates or
rebuilds `<DB_NAME>_test` from migrations and seed data before a run; it never
uses the local database named by `DB_NAME` directly. Keep `DB_*` pointed at a
local PostgreSQL instance and do not set `DATABASE_URL` in test mode.

## Deploying to Render

The Render Blueprint is in `render.yaml`. It creates a web service named
`tile-quest-donnalynnares` and a PostgreSQL database named
`tile-quest-donnalynnares-db`. The service uses Render's `DATABASE_URL`, runs
pending migrations, creates the first admin account if its settings are
provided, and then starts the API.

Set `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` in
Render's environment settings; these values are intentionally not stored in the
Blueprint. Render generates `JWT_SECRET`. Do not use the local demo credentials
or commit production secrets. Set `DB_SSL=true` only when the database provider
requires SSL.

## API documentation

The [OpenAPI 3 document](https://tile-quest-donnalynnares.onrender.com/api/v1/openapi.json)
describes the Hub Contract, account, question-bank, and gameplay endpoints.
[Swagger UI](https://tile-quest-donnalynnares.onrender.com/api/v1/docs/) lets you
try them in a browser. Use **Authorize** after logging in to supply the bearer
token for protected routes. The Swagger document defines the common error
response shape and server-timed answer rules.

Live API: https://tile-quest-donnalynnares.onrender.com/api/v1

## SE1 portfolio

The portfolio describes the backend as it is built today:

- [Technical specification](docs/technical-spec.md): architecture, data, security, quality, and design decisions.
- [Data dictionary](docs/data-dictionary.md): tables, columns, and database rules.
- [API reference](docs/api-reference.md): generated list of endpoints and responses.
- [User guide](docs/user-guide.md): steps for players, hosts, admins, and the Library Game Hub.
- [SE2 handoff](docs/se2-handoff.md): live connection details, screens, and the frontend backlog.
- [Changelog](CHANGELOG.md) and [development journey](docs/development-journey.md): milestone history and reflections.

After applying database migrations, refresh the generated references with
`npm run docs:dictionary` and `npm run docs:api`.
The six files in `docs/diagrams/` are maintained separately.
