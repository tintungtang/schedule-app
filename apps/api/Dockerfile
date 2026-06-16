FROM docker.io/node:lts-alpine AS builder

WORKDIR /workspace

COPY package*.json ./
RUN npm ci --no-audit --no-fund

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
RUN npm ci --omit=dev --no-audit --no-fund
RUN npm install --no-save --no-audit --no-fund prisma@6.19.3
RUN npx prisma generate --schema=./prisma/schema.prisma

CMD ["node", "main.js"]
