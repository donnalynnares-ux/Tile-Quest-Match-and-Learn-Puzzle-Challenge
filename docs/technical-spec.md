# Technical specification: Tile Quest API

| Project detail | Value |
|---|---|
| Version | 1.3.0 |
| Course | CS 313 Software Engineering 1, final backend build |
| Developer | Donnalyn Nares (donnalynnares-ux), BSCS 3-1 |
| Group | Group 4 |

## 1. Purpose and scope

Tile Quest is a library learning game for SorSU Bulan Campus. A host prepares a question set and starts a game. Players join with an account and nickname, answer questions, and compete for scores. The Library Game Hub reads finished games and completion results.

This SE1 project is the backend: it provides the HTTP API, validates requests, applies game rules, stores data in PostgreSQL, and reports results. The SE2 project will build the browser interface that calls this API. The backend does not include that player or host interface.

## 2. Architecture

![Backend architecture diagram](diagrams/architecture.png)

A request enters through Express middleware, which adds security headers, parses JSON, checks browser origins, and mounts the versioned routes. A route selects the endpoint and applies authentication and validation. The controller translates the HTTP request into a service call. Services enforce game and account rules, repositories perform database operations, and Sequelize models describe the tables. The response travels back through the shared error handler if anything fails.

| Layer | Folder | Responsibility | Should not do |
|---|---|---|---|
| Routes | `src/routes/` | Map HTTP paths and verbs to controllers; apply route-level middleware. | Put game calculations or SQL in route declarations. |
| Middleware and validators | `src/middlewares/`, `src/validators/` | Check identity, role, uploaded files, and request fields before controller work. | Decide game outcomes or write database queries. |
| Controllers | `src/controllers/` | Read request data, call a service, and send the documented HTTP status and JSON response. | Contain database persistence or duplicate game rules. |
| Services | `src/services/` | Apply account, question-bank, gameplay, scoring, and result rules. | Trust client-supplied scores or timers. |
| Repositories | `src/repositories/` | Read and write records using Sequelize. | Decide whether an action is allowed by game rules. |
| Models and migrations | `src/models/`, `db/migrations/` | Describe database records and versioned schema changes. | Expose password hashes or let model associations replace explicit business rules. |

## 3. Data

The database has 13 application tables. Seven newer tables (`users`, `question_sets`, `questions`, `choices`, `game_sessions`, `players`, and `answers`) support the current account, question-bank, gameplay, and Hub flows. Six legacy tables (`Admins`, `Players`, `Levels`, `Puzzles`, `Questions`, and `Game_Progresses`) preserve the original standalone puzzle demo. The [data dictionary](data-dictionary.md) lists every table, column, type, default, and database rule.

![Entity relationship diagram](diagrams/erd.png)

PostgreSQL is the final guard against duplicate or missing relationships. Unique rules protect school IDs, email addresses, join pins, one seat per account per session (`uq_one_seat`), and one answer per player per question (`uq_player_question_answer`). Foreign keys keep child rows attached to real parent records and migrations specify deletion behavior. The API translates named database conflicts into stable client errors in [`constraint-map.js`](../src/errors/constraint-map.js). The question service also requires exactly one correct choice for a question; that is checked in application code rather than a database constraint.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Passwords must be at least 8 characters and no more than 72 UTF-8 bytes, include a letter and a number, and are stored as bcrypt hashes. Passwords and hashes are never returned by account endpoints. |
| Login and tokens | Login returns a signed JWT. A signature proves the token has not been changed; it does not encrypt the token contents. Protected requests send it in `Authorization: Bearer <token>`. |
| Roles | New registrations are always `PLAYER`. `HOST` or `ADMIN` access is granted by an administrator. The server checks the current account role for protected operations. |
| Input and uploads | Express validators check request data before services run. Sorting fields are allow-listed. Covers accept PNG or JPEG only, are limited to 1 MB, and receive server-generated filenames. |
| Trust boundary | The server controls the active question, start time, answer correctness, elapsed time, score, and completion result. The question endpoint hides correctness, and answer requests cannot provide a score or timer. |
| Browsers (CORS) | Browser origins must exactly match `CORS_ORIGINS`. Requests without an `Origin` header are allowed for non-browser clients such as Postman and the Hub. |
| The Hub | `GET /results` requires the shared `X-Hub-Key`. The key and production credentials are configured as environment secrets and are not stored in source files. |

Unknown school IDs and incorrect passwords receive the same login failure response so the endpoint does not reveal whether an account exists. Helmet sets common HTTP security headers. The API trusts one proxy hop only in production, as required behind Render's proxy.

## 5. Quality

Jest and Supertest cover both isolated service behavior and complete HTTP requests through Express. The current suite has 15 test files and 71 tests. The Week 15/16 check recorded 90.3% line coverage, above the configured 60% minimum. The Postman collection contains 65 requests and 93 assertions; its last recorded fresh-database run passed all requests and assertions. `npm run check` runs the course scorecard and rebuilds its configured database, so it must only be pointed at a disposable database.

Useful commands:

```sh
npm test
npm run test:coverage
npm run check
```

## 6. Deployment

Render reads [`render.yaml`](../render.yaml) to create the `tile-quest-donnalynnares` Node web service and its managed PostgreSQL database in Singapore. The service connects with Render's `DATABASE_URL`; startup runs pending Sequelize migrations, creates the first admin if its dashboard settings are supplied, then starts Express. Secrets such as `JWT_SECRET`, `HUB_API_KEY`, and `ADMIN_PASSWORD` belong in Render's environment settings.

- Live API: <https://tile-quest-donnalynnares.onrender.com/api/v1>
- Health: <https://tile-quest-donnalynnares.onrender.com/api/v1/health>
- Swagger UI: <https://tile-quest-donnalynnares.onrender.com/api/v1/docs/>

The free web service can sleep after about 15 minutes without requests and may take around a minute to wake. The free PostgreSQL plan expires 30 days after creation. The service has no persistent disk, so uploaded cover files may disappear when it restarts. Keep backups of important data and do not treat free hosting as permanent storage.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Use PostgreSQL constraints as well as service validation. | Constraints remain effective even when two requests arrive at nearly the same time or a code path forgets a check. | Rely only on checking records in JavaScript, which can allow duplicates under concurrent requests. |
| Calculate answer time and points on the server. | A player's browser can be changed, so client-provided time or points would not be trustworthy. | Accepting a score or timer from the game client. |
| Give each player one answer per question. | A unique database rule prevents retries from awarding points twice and gives the player a clear, predictable rule. | Allowing repeated attempts and trying to subtract or reconcile scores later. |
| Keep the API and database secrets in environment settings. | Source files and public build logs are not safe places for credentials. | Committing example production values or embedding them in the Render Blueprint. |
| Use generated documentation from the live schema and OpenAPI file. | The data dictionary follows migrations, and the printed API reference stays aligned with Swagger UI. | Hand-copying every column and endpoint into documents that can drift from the implementation. |
