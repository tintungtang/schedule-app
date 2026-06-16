FROM docker.io/node:lts-alpine AS builder

WORKDIR /workspace

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npx nx build api --configuration=production

FROM docker.io/node:lts-alpine AS runtime

ENV HOST=0.0.0.0
ENV PORT=3333
ENV APP_GLOBAL_PREFIX=api

WORKDIR /app

COPY --from=builder /workspace/apps/api/dist ./
COPY --from=builder /workspace/prisma ./prisma
RUN npm --omit=dev -f install
RUN npx prisma generate --schema=./prisma/schema.prisma

CMD ["node", "main.js"]
