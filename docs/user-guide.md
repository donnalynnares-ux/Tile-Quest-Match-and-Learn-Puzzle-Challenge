# User guide: Tile Quest API

This guide explains the backend steps for each kind of user. The live API is
`https://tile-quest-donnalynnares.onrender.com/api/v1`. For local development,
use `http://localhost:3001/api/v1`. Interactive endpoint details are in
[Swagger UI](https://tile-quest-donnalynnares.onrender.com/api/v1/docs/).

## Before using protected endpoints

1. Register with `POST /auth/register`, providing a school ID, full name, email,
   and password. Every new account starts as a `PLAYER`.
2. Log in using `POST /auth/login` with the school ID and password.
3. Copy the returned token. For protected endpoints, send
   `Authorization: Bearer <token>`. In Swagger UI, click **Authorize** and
   paste the token itself.
4. Tokens expire. If a request returns 401, log in again and use the new token.

Do not share your token or save it in a public place. A token is signed, not
encrypted.

## Players

1. Ask the host for the six-digit session code.
2. Join with `POST /sessions/{code}/players`, a valid login token, and a
   nickname. Joining again with the same account returns the same seat.
3. When the host starts the game, read the current question from
   `GET /sessions/{code}/question`. It shows the choices but never reveals the
   correct one.
4. Submit `question_id` and `choice_id` to `POST /sessions/{code}/answers`
   before the 20-second limit. Do not send a score or elapsed time: the server
   measures both and calculates the points. Each player gets one attempt per
   question.
5. View scores with `GET /sessions/{code}/leaderboard?limit=10`. Players with
   the same score share a rank.

A correct answer submitted within the time limit earns up to 1,000 points; the
score drops as the answer takes longer. A wrong or late answer earns zero. The
Hub marks a player complete only when they answered every question in that
session's question set correctly.

## Hosts

1. Log in with a `HOST` or `ADMIN` account.
2. Create a question set with `POST /question-sets`, then add questions and
   choices through `/question-sets/{id}/questions`. Every question must have
   exactly one correct choice.
3. Create a game session with `POST /sessions`, using the set's ID. Share the
   returned six-digit code with players.
4. Start the session with `PATCH /sessions/{code}` and
   `{"status":"RUNNING"}`. This starts the first question and its server-side
   timer.
5. Advance with `{"current_position": n}`, where `n` is exactly one higher than
   the current position. Skipping a question is not allowed. Close the session
   with `{"status":"CLOSED"}` after the last question.

Hosts can manage their own question sets. An administrator can manage user
roles; registering a new account cannot create a host account.

## Administrators

An administrator can list accounts with `GET /users` and change a user's role
with `PATCH /users/{id}/role`. The role must be `PLAYER`, `HOST`, or `ADMIN`.
Administrators cannot change their own role, so another administrator must
perform that change.

## Library Game Hub

The Hub reads finished games from `GET /results` using the `X-Hub-Key` header.
It can add `?since=<date-time>` to request only games that ended after a
specific time. The response includes players, their scores, whether each
player completed every question correctly, and the podium.

## Common errors

Errors use this format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "A readable explanation"
  }
}
```

- **400 Bad Request:** a field is invalid, such as a malformed answer.
- **401 Unauthorized:** the token is missing, invalid, or expired; or the Hub
  key is missing or incorrect.
- **403 Forbidden:** the account is signed in but lacks the required role or
  does not own the question set.
- **404 Not Found:** the requested question set, question, or session does not
  exist.
- **409 Conflict:** the request is valid but does not fit the current game
  state, such as answering twice, skipping a question, or advancing after the
  last question.

The full endpoint list and response codes are in the generated
[API reference](api-reference.md).
