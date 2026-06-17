# API Client Generation

The Angular schedule app uses OpenAPI Generator to build typed models and API
services from the Nest Swagger document.

## Generate

```bash
npm run generate-api
```

The script:

1. Exports the Nest Swagger document to `tmp/openapi.json`.
2. Runs OpenAPI Generator with `typescript-angular`.
3. Writes generated clients and models to
   `apps/schedule-task-management/src/app/api/generated`.

The generator version is pinned in `openapitools.json`. Generator options live
in `openapi-generator.config.json`.

## Updating DTOs

When API DTOs or controller response shapes change, run `npm run generate-api`
and commit the generated files with the API changes. Prefer importing generated
request and response models from
`apps/schedule-task-management/src/app/models/schedule-task.model.ts` rather
than creating duplicate Angular DTO interfaces.
