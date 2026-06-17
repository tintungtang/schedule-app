FROM docker.io/node:lts-alpine AS builder

WORKDIR /workspace

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npx prisma generate
RUN npx nx build api --configuration=production

FROM docker.io/node:lts-alpine AS runtime

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV API_PORT=3000
ENV APP_GLOBAL_PREFIX=api

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --from=builder /workspace/apps/api/dist ./
COPY --from=builder /workspace/prisma ./prisma
RUN npm install --no-save --no-audit --no-fund prisma@6.19.3
RUN npx prisma generate --schema=./prisma/schema.prisma

EXPOSE 3000

CMD ["sh", "-c", "export DATABASE_URL=\"postgresql://${DATABASE_USERNAME}:${DATABASE_PASSWORD}@${DATABASE_HOST}:${DATABASE_PORT}/${DATABASE_NAME}?schema=public\" && npx prisma migrate deploy --schema=./prisma/schema.prisma && node main.js"]
