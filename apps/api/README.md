# Schedule Task API

NestJS API for creating and executing schedule tasks.

## Local Setup

```bash
npm install
cp .env.example .env
docker-compose up -d postgres mailhog
npx prisma generate
npx prisma migrate deploy
npx nx serve api
```

The API listens on `http://localhost:3333/api`. Swagger is served at
`http://localhost:3333/docs`.

## Endpoints

- `GET /health`
- `GET /ready`
- `GET /docs`
- `POST /api/schedules`
- `POST /api/schedules/push`
- `GET /api/schedules`
- `GET /api/schedules/:id`
- `PATCH /api/schedules/:id/cancel`

## Verification

```bash
npx nx run api:test
npx nx run api:typecheck
npx nx run api:build
npx nx run api:lint
```

## Docker Compose

```bash
cp .env.example .env
docker-compose up --build
```

The API container waits for PostgreSQL, applies Prisma migrations, and starts
the built Nest server.
