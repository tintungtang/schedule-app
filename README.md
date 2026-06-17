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
cp .env.example .env
docker compose up -d postgres mailhog
npx prisma generate
npx prisma migrate deploy
npx nx serve api
```

The API starts on `http://localhost:3333/api` by default. Swagger is available
at `http://localhost:3333/docs`.

## Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

Compose starts:

- `app`: API on `http://localhost:3333/api`
- `postgres`: PostgreSQL on `localhost:5432`
- `mailhog`: SMTP on `localhost:1025`, UI on `http://localhost:8025`

The API container waits for PostgreSQL, applies Prisma migrations, and then
starts the server.

## API

Health:

- `GET /health`
- `GET /ready`
- `GET /docs`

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
- Set strong `POSTGRES_PASSWORD` and `DATABASE_URL` values outside local
  development.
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
