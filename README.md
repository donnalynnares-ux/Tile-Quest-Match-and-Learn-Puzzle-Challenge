# Tile Quest: Match and Learn Puzzle Challenge

Tile Quest is an educational puzzle game API for the SorSU Bulan Campus library. Hosts prepare question sets and open game sessions; players join with a server-generated six-digit code, take a stable seat, and earn points as they play.

## Technologies

- Node.js 22 or newer and Express 5
- PostgreSQL and Sequelize 6 / sequelize-cli
- `express-validator` for request validation
- Jest and Supertest for automated tests
- Postman for API checks (`postman/Tile-Quest-Week-11.postman_collection.json`)

## Setup

1. Install Node.js 22+ and PostgreSQL 16+.
2. Install project dependencies with `npm install`.
3. Copy `.env.example` to `.env` and set your PostgreSQL database name, user, password, host, and listening port (`DB_PORT`). Set `JWT_SECRET` to a long, random value and configure `CORS_ORIGINS` for the frontend origin. Do not share or commit `.env`.
4. Create the database and apply its migrations and seed data:

   ```text
   npm run db:create
   npm run db:migrate
   npm run db:seed
   ```

   If your database already exists, skip `db:create`. Keep a backup before running database reset or wipe scripts.
5. Start the API with `npm run dev` for development or `npm start` for a normal start.

The default API base path is `http://localhost:3001/api/v1` (change `PORT` in `.env` to use another port). The health endpoint is `GET /health`.

## Demo identity and authorization

This Week 11 build uses the temporary `X-Demo-User` header containing a seeded user's `school_id`. Seeded examples are `2099-0001` (host), `2099-0003` (second host), `2099-0002` (player), and `2099-0004` (second player). The header is only a classroom development stand-in: anyone can submit another user's school ID. The middleware intentionally prevents this mode from running when `NODE_ENV=production`; replace it with verified authentication before production deployment.

- Question-set create, list, update, and delete require `HOST` or `ADMIN`.
- A host may update or delete only their own question sets. An admin may manage any host's sets.
- Game-session creation and status changes require `HOST` or `ADMIN`; only the owning host or an admin may change a session's status.
- Joining requires an identified account. A player already holding a seat in another open session receives `409 ALREADY_IN_GAME`.
- Public session and player-list reads do not require a demo-user header.

Example request header:

```text
X-Demo-User: 2099-0001
```

## API endpoints

All routes below are prefixed with `/api/v1`.

### Host-managed question sets

| Method and route | Access | Success |
|---|---|---|
| `GET /question-sets` | Host or admin | `200`, array of owned sets (admins see all) |
| `GET /question-sets/:id` | Host or admin | `200`, one set |
| `POST /question-sets` | Host or admin | `201`, created set |
| `PATCH /question-sets/:id` | Owner or admin | `200`, updated set |
| `DELETE /question-sets/:id` | Owner or admin | `204`, no body |

Question-set creation accepts `title` (3–150 characters), optional `subject` (up to 60 characters), and optional boolean `is_public`. Updates accept one or more of those fields. Ownership is always assigned from the authenticated/demo identity; client-supplied owner IDs are ignored.

### Game sessions and players

| Method and route | Access | Success |
|---|---|---|
| `POST /sessions` | Host or admin | `201`, created session with a six-digit `code` |
| `GET /sessions/:code` | Public | `200`, session details |
| `PATCH /sessions/:code` | Owning host or admin | `200`, updated session status |
| `POST /sessions/:code/players` | Identified user | `201` first join, `200` same-session rejoin |
| `GET /sessions/:code/players` | Public | `200`, player IDs, nicknames, and scores |

Create a session with `{"set_id": 1}`. Change status with `{"status": "RUNNING"}` and later `{"status": "CLOSED"}`. Allowed transitions are `LOBBY → RUNNING → CLOSED` or `LOBBY → CLOSED`. The server generates the join code and assigns the host; neither is accepted from the request body.

Join with `{"nickname": "Player One"}`. A returning player receives the same `player_id` (their seat), nickname, and score. New players can join only while the session is in `LOBBY`; closed or full sessions reject new seats. The current game capacity is the existing game-info limit of 20 players.

### Other existing endpoints

| Method and route | Access | Success |
|---|---|---|
| `GET /health` | Public | `200` when the database is reachable |
| `GET /game-info` | Public | `200`, game metadata |
| `GET /results` | Library Hub key (`X-Hub-Key`) | `200`, completed-game results |

## Validation and errors

Route validators check required values, types, lengths, integer IDs, six-digit session codes, nicknames, and allowed status values. Controllers use only validated fields. Validation failures return `400`; unauthenticated requests return `401`; role or ownership failures return `403`; missing resources return `404`; state and database conflicts return `409`; unexpected server failures return a generic `500` message.

Errors use this JSON shape:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "title must be 3 to 150 characters long",
    "details": [
      {
        "field": "title",
        "message": "title must be 3 to 150 characters long"
      }
    ]
  }
}
```

## Testing

- Run automated tests with `npm test`. The API tests require the configured PostgreSQL database to be available.
- Import `postman/Tile-Quest-Week-11.postman_collection.json` into Postman. Set `hostSchoolId`, `otherHostSchoolId`, `playerSchoolId`, and `secondPlayerSchoolId` to seeded accounts first. The optional `fullGameCode` check expects a session that already has the configured 20 seats.
- Database constraint responses are mapped in `src/errors/constraint-map.js`. The API does not expose owner IDs or database-controlled join codes, so a client cannot directly manufacture every database constraint failure; those mappings are also covered by focused automated tests.

