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
- Dates worked: 2026-12-17 · Time spent: [add the hours]
- Goal: Add pagination, nested question and choice content, and safe picture uploads to the question-bank API.
- What I built: Offset pagination with the shared `{ data, meta }` envelope; allow-listed sorting and search; nested question CRUD under question sets; Sequelize choice records with exactly one correct choice; transactions for question-and-choice writes; and a PNG/JPEG cover upload route with server-generated filenames.
- Evidence: [add the pull request link] · [add commit hashes]
- Problem I hit: The initial create response retained stale choice associations, and nested pagination counted joined choices as duplicate questions.
- How I solved it: Reloaded questions with their choice association after transaction writes and enabled distinct counting for eager-loaded choice lists.
- Decision and trade-off: Question text and choices are validated as JSON, while cover files remain multipart uploads. Files are capped at 1 MB and only PNG/JPEG types are accepted.
- Changes to my design set: Added `choices` and `question_sets.cover_url`, plus nested `/question-sets/:id/questions` routes and `POST /question-sets/:id/cover`.
- What I would explain to a classmate: Pagination protects list endpoints from large responses, and nested transactions keep a question and all of its choices consistent even if a database write fails.

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
