# User guide: [Your Game Title] API

How each kind of user works with the API. Local base URL: `http://localhost:3001/api/v1`. Every documented endpoint can be tried in Swagger UI at `/docs/` once the documentation routes are mounted.

## Players

1. Register an account, log in, and keep the bearer token.
2. Join a game with its six-digit code and a nickname. Rejoining with the same account returns the existing seat.
3. While the host runs the game, call `GET /sessions/{code}/question` to see the current question and choices. The response deliberately omits which choice is correct.
4. Submit `question_id` and `choice_id` to `POST /sessions/{code}/answers` before the 20-second limit. The server checks the answer time and correctness; clients cannot submit points or elapsed time. Each player gets one attempt per question.
5. View scores and ranks at `GET /sessions/{code}/leaderboard?limit=10`. Tied scores share a rank.

A player counts as completed for the Library Game Hub only after answering every question in the session's question set correctly. A wrong or late answer earns no points and means that player's run is not completed.

## Hosts

1. Prepare a question set with at least one question and choices.
2. Create a session using that set, let players join, and start it with `PATCH /sessions/{code}` and `{"status":"RUNNING"}`. This sets the current question to position 1 and starts its server-side timer.
3. After the players have answered the current question, advance using `{"current_position": n}` where `n` is exactly one greater than the current position. Skipping ahead returns 409. Close the session with `{"status":"CLOSED"}` after the final question.

## Admins

Admins manage accounts and roles through the `/users` endpoints. New accounts are always players; an admin can promote a player to HOST.

## The Library Game Hub

The Hub reads finished games from `GET /results` with the `X-Hub-Key` header. Add `?since=<date-time>` to receive games that ended after that time. The response includes each player's score and the all-correct completion flag, plus ranks and the podium.

## When something goes wrong

Errors use `{ "error": { "code": "...", "message": "..." } }`. Common gameplay conflicts include `GAME_NOT_RUNNING`, `NOT_CURRENT_QUESTION`, `NOT_NEXT_QUESTION`, `NO_MORE_QUESTIONS`, and `QUESTION_ALREADY_ANSWERED`. Invalid choices return 400; a user without a seat cannot submit answers.
