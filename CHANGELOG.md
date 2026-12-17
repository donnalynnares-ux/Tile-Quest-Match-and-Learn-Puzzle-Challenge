# Changelog

All notable changes, newest first.

## 1.3.0 (Weeks 15 to 16): API documentation and SE1 portfolio
- Published the OpenAPI 3 contract and interactive Swagger UI for the complete API.
- Added the live Render API and its documentation links to the project guide.
- Completed the SE1 portfolio with system design, data dictionary, API reference, user guide, and SE2 handoff documentation.
- Documented security, gameplay, database, and deployment decisions in plain language.
- Created the 6 diagrams

## 1.2.1 (Week 14): Automated tests and server preparation
- Added isolated unit and HTTP tests, with coverage reporting and a minimum coverage threshold.
- Prepared production database connections, security headers, CORS, and Render startup.
- Kept tests on a dedicated database so they cannot erase the development database.

## 1.2.0 (Week 13): A more useful question bank
- Added paginated question-set lists with search and safe sorting.
- Added nested question and choice management, including checks that each question has exactly one correct choice.
- Added PNG and JPEG cover uploads with a 1 MB size limit and server-generated filenames.

## 1.1.0 (Week 12): Accounts and secure logins
- Added registration and login with bcrypt-protected passwords and signed JWTs.
- Added role-based access for admin user listings and role changes.
- Added auth tests, API documentation, and a Postman collection.

## 1.0.0 (Weeks 10 to 11): foundation
- Set up the Express API with PostgreSQL, Sequelize, environment-based settings, and database migrations and demo data.
- Added question set create, read, update, and delete endpoints.
- Added game session endpoints to create a game, look it up by code, and start or close it.
- Added player endpoints to join or rejoin a game and list its players and scores.
- Added health and game information endpoints, plus a temporary demo-user header for local development.
- Added week 11 kit
