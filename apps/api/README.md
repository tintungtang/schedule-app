# Schedule Task API

NestJS backend for creating and processing scheduled tasks.

## Stack

- Node.js
- NestJS
- PostgreSQL
- Prisma ORM
- Docker Compose
- Swagger/OpenAPI

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create local environment config:

   ```bash
   cp .env.example .env
   ```

3. Start PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

4. Generate Prisma Client and apply the schema:

   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. Run the API:

   ```bash
   npm exec nx serve api
   ```

## Endpoints

- `GET /health`
- `GET /ready`
- `GET /docs`
- `POST /api/schedules`
- `POST /api/schedules/push`
- `GET /api/schedules`
- `GET /api/schedules/:id`
- `PATCH /api/schedules/:id/cancel`

## Docker Compose

Build and run the API with PostgreSQL:

```bash
cp .env.example .env
docker compose up --build
```

The Compose API container applies the Prisma schema before starting the Nest
server.
