# API reference: Tile Quest Match and Learn Puzzle Challenge API 1.3.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. For protected endpoints, include the token from login in the Authorization header.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Is the API up, and can it reach the database? | nothing | 200, 503 |
| GET | `/game-info` | What the Hub shows about this game | nothing | 200 |
| GET | `/results` | Finished games, every player, and the podium (rule 7) | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Create a PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | School ID and password in, a token out | nothing | 200, 400, 401 |
| GET | `/auth/me` | The account of the token | login | 200, 401 |
| GET | `/users` | List accounts (ADMIN only) | login | 200, 401, 403 |
| PATCH | `/users/{id}/role` | Change a user's role (ADMIN only) | login | 200, 400, 401, 403, 404, 409 |

## Question Bank

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List question sets with pagination and sorting | login | 200, 400, 401 |
| POST | `/question-sets` | Create a question set | login | 201, 400, 401 |
| GET | `/question-sets/{id}` | Get one question set | login | 200, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Update a question set | login | 200, 400, 401, 403, 404 |
| DELETE | `/question-sets/{id}` | Delete a question set | login | 204, 401, 403, 404 |
| GET | `/question-sets/{id}/questions` | List questions in a question set | login | 200, 401, 403, 404 |
| POST | `/question-sets/{id}/questions` | Create a question and its choices | login | 201, 400, 403, 404 |
| GET | `/question-sets/{id}/questions/{questionId}` | Get one question and its choices | login | 200, 404 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Update a question or replace its choices | login | 200, 400, 403, 404 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question | login | 204, 403, 404 |
| POST | `/question-sets/{id}/cover` | Upload a PNG or JPEG question-set cover | login | 200, 400, 413 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a game session from a question set | login | 201, 401, 403, 404 |
| GET | `/sessions/{code}` | Read a game session by join code | nothing | 200, 404 |
| PATCH | `/sessions/{code}` | Start or close a game, or advance exactly one question | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/players` | List players seated in a session | nothing | 200, 404 |
| POST | `/sessions/{code}/players` | Join a session or return to an existing seat | login | 200, 201, 401, 409 |
| GET | `/sessions/{code}/question` | Read the current question and choices without correctness data | login | 200, 401, 403, 409 |
| POST | `/sessions/{code}/answers` | Submit one answer for the current question | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | List the highest-scoring players with shared ranks for ties | nothing | 200, 400, 404 |

