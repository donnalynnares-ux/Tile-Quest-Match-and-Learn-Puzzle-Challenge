# Tile Quest Match and Learn Puzzle Challenge API

Backend API for **Tile Quest Match and Learn Puzzle Challenge**, an educational tile-matching game for the SorSU Bulan Campus library.

## Technologies

- Node.js 22 or newer and Express 5
- PostgreSQL 16 or newer
- Sequelize 6 and `sequelize-cli`
- JWT bearer authentication, `bcryptjs`, and `express-validator`

## Installation and database setup

1. Install Node.js and PostgreSQL, then install the project dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env`. Set the database name, user, password, and host to match your local PostgreSQL setup. Set `JWT_SECRET` to a private random value (at least 32 random bytes), and configure `HUB_API_KEY` for the Library Game Hub.

   The application requires `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `HUB_API_KEY`, `JWT_SECRET`, and `CORS_ORIGINS`. `DB_HOST`, `DB_PORT`, `PORT`, and `JWT_EXPIRES_IN` are also configurable. Never commit `.env` or share its secrets.

3. Create the database, apply migrations, and load seed data:

   ```sh
   npm run db:create
   npm run db:migrate
   npm run db:seed
   ```
   ```

   `npm run db:reset` drops and rebuilds the database configured by `.env`; use it only when you intend to erase that database's data.

4. Start the API:

   ```sh
   npm start
   ```

The sample `.env.example` sets `PORT=3001`. The API base URL is `http://localhost:3001/api/v1` with that configuration.

## Demo accounts

All seeded demo accounts use the password `DemoPass123!`.

| School ID | Role |
|---|---|
| `2099-0001` | HOST |
| `2099-0002` | PLAYER |
| `2099-0003` | HOST |
| `2099-0004` | PLAYER |
| `2099-0005` | PLAYER |
| `2099-0006` | ADMIN |

Newly registered accounts are always created as `PLAYER`. The server stores only a bcrypt password hash and never returns it. After login, send the token as `Authorization: Bearer <token>`.

## API

All routes are under `/api/v1`. JSON validation and application errors use this shape:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "A clear explanation."
  }
}
```

| Method and path | Access | Success |
|---|---|---|
| `GET /health` | Public | `200` when the database is up; `503` otherwise |
| `GET /game-info` | Public | `200` game metadata |
| `GET /results` | Library Game Hub (`X-Hub-Key`) | `200`; optionally filter with `?since=<date-time>` |
| `POST /auth/register` | Public | `201` `{ "user": ... }` |
| `POST /auth/login` | Public | `200` `{ "token", "token_type", "expires_in", "user" }` |
| `GET /auth/me` | Any authenticated account | `200` `{ "user": ... }` |
| `GET /users` | ADMIN | `200` account list |
| `PATCH /users/:id/role` | ADMIN | `200` updated account |
| `GET /question-sets` | HOST or ADMIN | `200` list |
| `POST /question-sets` | HOST or ADMIN | `201` created set |
| `GET /question-sets/:id` | HOST or ADMIN | `200` one set |
| `PATCH /question-sets/:id` | HOST or ADMIN | `200` updated set |
| `DELETE /question-sets/:id` | HOST or ADMIN | `204` |
| `POST /sessions` | HOST or ADMIN | `201` session with a six-digit join code |
| `GET /sessions/:code` | Any authenticated account | `200` session |
| `PATCH /sessions/:code` | HOST or ADMIN | `200` updated session (`RUNNING` or `CLOSED`) |
| `POST /sessions/:code/players` | PLAYER | `201` first join; `200` when rejoining the same seat |
| `GET /sessions/:code/players` | Any authenticated account | `200` player list |

Registration requires `school_id`, `full_name`, `email`, and a password of 8–72 characters containing a letter and a number. Login requires a school ID and password. Invalid input returns `400`; invalid credentials or a missing/invalid token returns `401`; an authenticated account without the required role returns `403`; missing resources return `404`; duplicate account data or business-rule conflicts return `409`. A player already in another session cannot join a second one.

The results endpoint is private to the Library Game Hub. Provide the configured key as `X-Hub-Key`; `?since=` must be a valid date-time.

## Tests and Postman

Run automated tests with:

```sh
npm test
```

Tests use a separate database named `<DB_NAME>_test`; configure PostgreSQL credentials that can create and rebuild that test database. The test setup resets and seeds only that test database.

Import `postman/tile-quest-week12.postman_collection.json` into Postman. Set its `baseUrl` collection variable if your server uses a different port. Run **Log in (run this folder first)** to populate the demo role tokens, then run **Accounts** and the authenticated API folders. The collection contains 45 requests, including authentication, role, validation, and session cases.
