# SE2 handoff: building the Tile Quest frontend

This handoff describes how the SE2 browser app can connect to the existing SE1
backend without relying on undocumented behavior.

## Connection

| Item | Value |
|---|---|
| Production API base URL | `https://tile-quest-donnalynnares.onrender.com/api/v1` |
| Production health check | `GET https://tile-quest-donnalynnares.onrender.com/api/v1/health` |
| Local API base URL | `http://localhost:3001/api/v1` |
| OpenAPI document | `https://tile-quest-donnalynnares.onrender.com/api/v1/openapi.json` |
| Interactive API docs | `https://tile-quest-donnalynnares.onrender.com/api/v1/docs/` |
| Contract | Hub Contract v1.3, plus Tile Quest account, question-bank, and gameplay routes |
| CORS | Add the exact deployed frontend origin to Render's `CORS_ORIGINS` setting. For local frontend work, allow its local origin as well. Separate multiple origins with commas. |

Render's free web service can sleep after about 15 minutes without traffic. The
first request after that may take around a minute. Show a loading state while
waiting; do not treat a slow first health response as a failed login. The free
PostgreSQL database expires after 30 days, so it is for the course deployment,
not permanent production data.

## Login and token handling

1. Register with `POST /auth/register` or log in with `POST /auth/login`.
2. Keep the returned token in application memory while the user is signed in.
   Do not put it in a URL, log it, or commit it to source control.
3. Send protected requests with `Authorization: Bearer <token>`.
4. If a request returns 401, ask the user to log in again. There is no token
   refresh endpoint.

Registration always creates a `PLAYER`. Host and admin features require an
account whose role was granted by an administrator. The browser should show
friendly messages for API errors, but the server's status and error code decide
what actually happened.

## Screens and the endpoints they use

| Screen or flow | Endpoints | Notes for the frontend |
|---|---|---|
| Register and sign in | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | Send school ID and password. Never display or store a password hash. Use the same user-facing login error for an unknown ID and a wrong password. |
| Admin account management | `GET /users`, `PATCH /users/{id}/role` | Requires an ADMIN token. New accounts are players; show role changes only to administrators. The API rejects attempts to change your own role. |
| Host question sets | `GET /question-sets`, `POST /question-sets`, `GET /question-sets/{id}`, `PATCH /question-sets/{id}`, `DELETE /question-sets/{id}` | Requires a HOST or ADMIN token. Lists are paginated; include `page` and `limit` when needed. |
| Edit questions | `GET`, `POST` `/question-sets/{id}/questions`; `GET`, `PATCH`, `DELETE` `/question-sets/{id}/questions/{questionId}`; `POST /question-sets/{id}/cover` | A question needs at least two choices and exactly one correct choice. Cover uploads are PNG/JPEG and at most 1 MB. |
| Host lobby and controls | `POST /sessions`, `GET /sessions/{code}`, `GET /sessions/{code}/players`, `PATCH /sessions/{code}` | Create from a question set. Show the returned code. Start with `{"status":"RUNNING"}`, advance exactly one position at a time, and close with `{"status":"CLOSED"}`. |
| Player join and play | `POST /sessions/{code}/players`, `GET /sessions/{code}/question`, `POST /sessions/{code}/answers` | Players need an account token. The question response hides correctness. Send only `question_id` and `choice_id`; the server starts the timer and calculates the score. |
| Scores and finished results | `GET /sessions/{code}/leaderboard?limit=10`, `GET /results` | Leaderboard ties share rank. `/results` is for the Library Game Hub and requires the private `X-Hub-Key`; do not put that key in browser code. |

The backend exposes HTTP requests, not a WebSocket event stream. The frontend
can refresh the current question and leaderboard at a reasonable interval.
Do not assume that a client-side countdown is authoritative; the server's
20-second question timer controls scoring.

## Known limits and SE2 backlog

1. **High priority — live experience:** Build the player, host, and admin
   screens around the existing HTTP flows. Add polling and clear waiting,
   offline, and conflict states; do not assume push notifications or websockets.
2. **High priority — secure configuration:** Keep `X-Hub-Key` and all database
   or admin secrets on the server. The browser only needs the public API URL
   and user bearer token.
3. **Medium priority — session availability:** The backend currently limits
   players per session and does not provide a reconnect-token refresh flow.
   Design the UI to show a clear full-session or expired-login message.
4. **Medium priority — deployment storage:** Uploaded cover files are served
   from local disk, and Render's free service has no persistent disk. Do not
   promise that covers survive a service restart.
5. **Before public release — hosting plan:** The free web service can sleep
   and the free database has a 30-day lifetime. Plan a supported persistent
   database and service tier before using the app beyond the course deployment.

Refer to the generated [API reference](api-reference.md) for all operations
and response status codes, and the [user guide](user-guide.md) for role-based
steps.
