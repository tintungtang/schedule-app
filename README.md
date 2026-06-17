# Schedule Task Application

NestJS and Nx application for creating, storing, and executing scheduled tasks.
The API supports one-shot scheduled jobs, immediate push jobs, idempotent
creation, cancellation, retry handling, execution logs, health checks, Swagger,
and Docker Compose.

## Stack

- Nx workspace
- NestJS API
- PostgreSQL
- Prisma ORM
- Vitest and Supertest
- Docker Compose with PostgreSQL and MailHog

## Requirements Coverage

Functional requirements:

- FR01: Create scheduled tasks with `scheduleAt` or `cronExpr`.
- FR02: Push immediate tasks with `POST /api/schedules/push`.
- FR03: Prevent duplicate work with `idempotencyKey`.
- FR04: List and fetch schedule task details.
- FR05: Cancel pending or retrying tasks.
- FR06: Pick up due tasks with the scheduler worker.
- FR07: Execute `FILE_READ`, `FILE_IMPORT`, `FORM_FILL`, and `EMAIL` handlers.
- FR08: Persist executions and task logs.
- FR09: Retry failed or timed-out tasks with configurable delay and max retry.
- FR10: Provide health, readiness, Swagger, Docker, and test coverage.

Non-functional requirements:

- NFR01: Structured JSON logging.
- NFR02: Correlation IDs on requests, responses, and logs.
- NFR03: Input validation with strict whitelisting.
- NFR04: Consistent success and error response envelopes.
- NFR05: Database-backed persistence with indexed task status/schedule fields.
- NFR06: Safe concurrent pickup with PostgreSQL row locks.
- NFR07: Containerized local runtime with Compose.
- NFR08: Unit and smoke tests for core workflows.

## Quick Start

```bash
npm install
npm run compose:dev:up
npm exec nx serve api
```

The API starts on `http://localhost:3333/api` by default. Swagger is available
at `http://localhost:3333/api/docs`. The API reads database settings from
individual `DATABASE_*` environment variables and builds its PostgreSQL
connection string at startup.

## Local PostgreSQL Development

Start PostgreSQL:

```bash
npm run compose:dev:up
```

Stop PostgreSQL:

```bash
npm run compose:dev:down
```

Stop PostgreSQL and remove local data:

```bash
docker compose -f docker-compose.dev.yml down -v
```

The development database uses a Docker volume named `postgres_data`, so data
persists across container restarts unless you run `down -v`.

Verify the container and health check:

```bash
npm run compose:dev:ps
npm run compose:dev:logs
docker exec schedule-postgres pg_isready -U scheduler -d scheduler_db
```

Connect from DBeaver, pgAdmin, or another PostgreSQL client with:

```text
Host: localhost
Port: 5432
Database: scheduler_db
Username: scheduler
Password: scheduler
```

The checked-in `.env.development` file contains these local development values.
For other environments, set:

```text
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=scheduler_db
DATABASE_USERNAME=scheduler
DATABASE_PASSWORD=scheduler
```

## Docker Compose

```bash
docker compose up --build
```

Compose starts:

- `web`: Angular frontend on `http://localhost` and `http://localhost:4200`
- `api`: Backend API on `http://localhost:3000`
- `postgres`: PostgreSQL on `localhost:5432`
- `mailhog`: SMTP on `localhost:1025`, UI on `http://localhost:8025`

Stop the system:

```bash
docker compose down
```

Stop the system and remove persisted PostgreSQL data:

```bash
docker compose down -v
```

Useful URLs:

- Frontend: `http://localhost` or `http://localhost:4200`
- Backend API: `http://localhost:3000`
- Swagger: `http://localhost:3000/api/docs`
- Mailhog UI: `http://localhost:8025`

The API container waits for PostgreSQL to become healthy, applies Prisma
migrations, and then starts the server. PostgreSQL data is stored in the
`postgres_data` Docker volume and persists across container restarts. The
frontend serves the production Angular build with nginx and proxies `/api` to
the backend service inside the Compose network.

## API

Health:

- `GET /health`
- `GET /ready`
- `GET /api/docs`

Schedules:

- `POST /api/schedules`
- `POST /api/schedules/push`
- `GET /api/schedules`
- `GET /api/schedules/:id`
- `PATCH /api/schedules/:id/cancel`

Generate the Angular typed API client from Swagger:

```bash
npm run generate-api
```

See [docs/api-generation.md](docs/api-generation.md) for generator options and
the update workflow.

Task types:

- `FILE_READ`: `{ "filePath": "/path/to/file.txt" }`
- `FILE_IMPORT`: `{ "files": ["/path/a.csv", "/path/b.csv"] }`
- `FORM_FILL`: `{ "template": "Hello {{name}}", "data": { "name": "Tin" } }`
- `EMAIL`: `{ "to": ["user@example.com"], "subject": "Hello", "body": "..." }`

## Testing And Verification

Use Nx targets from the workspace root:

```bash
npx nx run api:test
npx nx run api:typecheck
npx nx run api:build
npx nx run api:lint
```

Run all workspace tests:

```bash
npx nx run-many -t test
```

## Security Notes

- Do not commit `.env`; it is ignored by Git.
- `.env.example` contains local-development placeholders only.
- Set strong database usernames and passwords outside local development.
- Unexpected server errors return a generic client message and log details with
  the correlation ID.

## Project Layout

```text
apps/api/src/app
├── common/       request correlation and structured logging
├── health/       liveness and readiness endpoints
├── prisma/       Prisma client provider
└── tasks/        schedule API, handlers, repository, and worker
```
