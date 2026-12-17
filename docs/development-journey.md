# Development journey: [your game title] API

Student: Donnalyn Nares · Section: 3-1 · Group: 4

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: [add the dates] · Time spent: [add the hours]
- Goal: Add password-based accounts and signed login tokens, then protect routes by role.
- What I built: A nullable `users.password_hash` column; bcrypt password hashing; `POST /auth/register`, `POST /auth/login` and `GET /auth/me`; and ADMIN-only `GET /users` and `PATCH /users/:id/role`. Registration always creates a PLAYER. JWT middleware loads the current role from the database, and role guards run before route validation.
- Evidence: [add the pull request link] · [add two or three commit hashes]
- Problem I hit: [describe a real issue encountered while building this milestone]
- How I solved it: [describe the debugging steps actually used and what fixed the issue]
- Decision and trade-off: Passwords must be 8–72 characters (at most 72 UTF-8 bytes), include a letter and a number, and are hashed with bcrypt cost 10. Unknown school IDs and wrong passwords return the same 401 so login cannot reveal which accounts exist. JWTs are signed, not encrypted.
- Changes to my design set: Add nullable `password_hash` to `users`; document the auth endpoints, bearer-token flow, PLAYER/HOST/ADMIN roles, and the admin-only role update.
- What I would explain to a classmate: Authentication identifies the caller; authorization decides what that caller may do. A valid login does not automatically grant access to every role-protected route.

## M2 · The question bank

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
