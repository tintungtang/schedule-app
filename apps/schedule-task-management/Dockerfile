FROM docker.io/node:lts-alpine AS builder

WORKDIR /workspace

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npx nx build schedule-task-management --configuration=production

FROM docker.io/nginx:1.27-alpine AS runtime

ENV API_PROXY_TARGET=http://api:3000

COPY apps/schedule-task-management/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /workspace/dist/apps/schedule-task-management/browser /usr/share/nginx/html

EXPOSE 80
