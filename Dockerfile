FROM node:24.18.0-bookworm-slim AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm build

FROM deps AS production
RUN pnpm prune --prod

FROM node:24.18.0-bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libheif-examples \
    && rm -rf /var/lib/apt/lists/*
RUN mkdir -p /data/private && chown node:node /data/private
COPY --from=production /app/node_modules ./node_modules
COPY --from=build /app/build ./
USER node
FROM runtime AS tenkai
ENV NODE_ENV=production HOST=0.0.0.0 LOG_LEVEL=info PRIVATE_STORAGE=/data/private WORKER_TIMEOUT_SECONDS=15 WORKER_CONCURRENCY=1
COPY start/tenkai.sh /app/tenkai.sh
CMD ["bash", "/app/tenkai.sh"]

FROM runtime AS web
CMD ["node", "bin/server.js"]
