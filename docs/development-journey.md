# Development journey: Tile Quest: Match and Learn Puzzle Challenge API

Student: Donnalyn Nares · Section: 3-1 · Group: 4

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: 2026-12-17 · Time spent: 1 hour
- Goal: Add password-based accounts and signed login tokens, then protect routes by role.
- What I built: A nullable `users.password_hash` column; bcrypt password hashing; `POST /auth/register`, `POST /auth/login` and `GET /auth/me`; and ADMIN-only `GET /users` and `PATCH /users/:id/role`. Registration always creates a PLAYER. JWT middleware loads the current role from the database, and role guards run before route validation.
- Evidence: No pull request link is recorded here. Commits: `d8eb11f` (password migration and demo accounts), `9d23a6c` (authentication and role-protected routes), `8e4833f` (auth tests).
- Problem I hit: The saved Postman question-bank requests still had sample authorization headers, and their cover fixture paths did not work from the repository root, so the collection failed on a fresh database.
- How I solved it: Updated the requests to use the saved HOST bearer token and repository-relative fixture paths, then reran the complete collection against a fresh database.
- Decision and trade-off: Passwords must be 8–72 characters (at most 72 UTF-8 bytes), include a letter and a number, and are hashed with bcrypt cost 10. Unknown school IDs and wrong passwords return the same 401 so login cannot reveal which accounts exist. JWTs are signed, not encrypted.
- Changes to my design set: Add nullable `password_hash` to `users`; document the auth endpoints, bearer-token flow, PLAYER/HOST/ADMIN roles, and the admin-only role update.
- What I would explain to a classmate: Authentication identifies the caller; authorization decides what that caller may do. A valid login does not automatically grant access to every role-protected route.

## M2 · The question bank
- Dates worked: 2026-12-17 · Time spent: 1 hour
- Goal: Add pagination, nested question and choice content, and safe picture uploads to the question-bank API.
- What I built: Offset pagination with the shared `{ data, meta }` envelope; allow-listed sorting and search; nested question CRUD under question sets; Sequelize choice records with exactly one correct choice; transactions for question-and-choice writes; and a PNG/JPEG cover upload route with server-generated filenames.
- Evidence: No pull request link is recorded here. Commits: `6b195f6` (question and cover schema), `b10bd5f` (question and choice endpoints), `36c61fa` (question-bank tests), `3e97df5` (docs and API collection).
- Problem I hit: The initial create response retained stale choice associations, and nested pagination counted joined choices as duplicate questions.
- How I solved it: Reloaded questions with their choice association after transaction writes and enabled distinct counting for eager-loaded choice lists.
- Decision and trade-off: Question text and choices are validated as JSON, while cover files remain multipart uploads. Files are capped at 1 MB and only PNG/JPEG types are accepted.
- Changes to my design set: Added `choices` and `question_sets.cover_url`, plus nested `/question-sets/:id/questions` routes and `POST /question-sets/:id/cover`.
- What I would explain to a classmate: Pagination protects list endpoints from large responses, and nested transactions keep a question and all of its choices consistent even if a database write fails.

## M3 · Gameplay
- Dates worked: 2026-12-17 · Time spent: 1 hour
- Goal: Make the server run the game's questions, check answers, award points, and publish a leaderboard and trustworthy Hub completion results.
- What I built: Persisted each session's current question position and start time; added gameplay question, answer, and leaderboard endpoints; and made answers unique per player and question. The gameplay question response hides correctness. The server validates the running session, seat, current question, and choice, then stores the answer and score in one transaction.
- Evidence: No pull request link is recorded here. Commits: `eb19afc` (gameplay state schema), `b8d9b8e` (gameplay and answer flows), `bce38b5` (gameplay tests), `70e379c` (API documentation and guide).
- Problem I hit: The server needed to decide whether an answer was on time and how many points it earned, instead of trusting values sent by a player's app.
- How I solved it: I made the server calculate elapsed time and points from its own question timer. A database uniqueness rule prevents a player from answering the same question twice, and one transaction keeps the saved answer and score together.
- Decision and trade-off: Questions stay in the selected session deck and are served by ascending ID. A correct answer within 20 seconds earns `round(1000 × (1 − elapsed / 40))`; wrong or late answers earn zero. One answer per question prevents retries and score farming. The Hub marks completion only when every question in the deck has a correct answer.
- Changes to my design set: Add `current_position` and `question_started_at` to `game_sessions`, enforce unique answers by player and question, and describe the gameplay endpoints and all-correct completion rule. Existing session and player endpoints remain; `PATCH /sessions/{code}` gains question advancement, and the question, answer, and leaderboard routes are added. No endpoint was dropped.
- What I would explain to a classmate: Store the question start time on the server and derive both elapsed time and points there; never trust a client's score or timer.

## M4 · Automated tests and server preparation
- Dates worked: 2026-12-17 · Time spent: 1 hour
- Goal: Prepare the API for a hosted production server and verify its behavior with isolated automated unit and HTTP tests.
- What I built: Added support for a hosted PostgreSQL `DATABASE_URL` and optional SSL, while keeping local `DB_*` settings. Configured production proxy trust, Helmet security headers, and CORS for listed browser origins and requests without an `Origin` header. Added a Render start command that runs migrations, creates the first admin when dashboard credentials are set, and starts the API. Named the Render service and database `tile-quest-donnalynnares`. Configured Jest, isolated test runs to `<DB_NAME>_test`, and added unit and API coverage for gameplay, authentication, question choices, error responses, and CORS.
- Evidence: `npm test` and `npm run test:coverage` pass: 14 suites, 69 tests, and 88.82% line coverage. The test-suite changes remain unstaged and uncommitted as requested.
- Problem I hit: Render supplies a PostgreSQL connection URL, while the API and migration configuration expected separate connection settings. The test setup also needed a firm boundary so a test run could not rebuild a local or hosted application database.
- How I solved it: Made the API and Sequelize CLI use `DATABASE_URL` in production and retain local `DB_*` settings. Test mode derives a separate `_test` database name, refuses `DATABASE_URL`, and only rebuilds that isolated database. A disposable production rehearsal also verified migrations, health, CORS, security headers, and admin login.
- Decision and trade-off: Proxy trust is enabled only in production. Secrets stay in Render's environment settings, not in the Blueprint. Unit tests mock repositories for precise rule checks; HTTP tests exercise the real app and test database. Coverage is required to remain above 60% of lines.
- Changes to my design set: Add the production connection URL and optional SSL settings, use Render-managed environment values, run migrations and optional admin creation before the server starts, and isolate automated tests in a dedicated database.
- What I would explain to a classmate: Unit tests quickly check one rule at a time; HTTP tests verify that middleware, validation, controllers, services, repositories, and the test database work together. Naming a separate test database prevents the test setup from wiping the data used by the app.

## M5 · API documentation and deployment
- Dates worked: 2026-12-17 · Time spent: 1 hour
- Goal: Publish a complete OpenAPI 3 description and browser-readable Swagger UI for the Tile Quest API.
- What I built: Mounted the documentation routes under `/api/v1`, served `src/docs/openapi.yaml` as `/openapi.json`, and served interactive Swagger UI at `/docs/`. Replaced starter placeholders and documented the Hub Contract, accounts, question bank, sessions, player seating, gameplay, answer scoring, and leaderboard operations.
- Evidence: The documentation HTTP test checks the OpenAPI 3 document and Swagger UI. The live Render API at `https://tile-quest-donnalynnares.onrender.com/api/v1` returns health 200 with the database up; its OpenAPI document and Swagger UI both return 200. The README includes the check badge and links to the live API documentation.
- Problem I hit: The starter specification was incomplete and included placeholder game values and one old example service name. It did not cover all of the question-set, session, and player routes, and the documentation router was not mounted.
- How I solved it: Mounted the router before authentication middleware, replaced placeholders with Tile Quest values, and expanded the YAML paths and components for every implemented route.
- Decision and trade-off: OpenAPI remains a hand-maintained source in `src/docs/openapi.yaml`, with Swagger UI generated from that file at startup. This keeps the contract readable and usable without changing runtime route behavior. The document describes request and response shapes but does not duplicate the implementation logic for every internal service.
- Changes to my design set: Added public documentation endpoints to the API, a browser authorization flow for JWT bearer tokens, and one consistent contract for Hub consumers and student developers.
- What I would explain to a classmate: OpenAPI is the API's written contract. Swagger UI turns that contract into a page where requests can be understood and tried, while the JSON endpoint lets tools and the Hub validate or generate clients from the same description.

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
