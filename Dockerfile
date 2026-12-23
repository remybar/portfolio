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

FROM node:24.18.0-bookworm-slim
WORKDIR /app
RUN mkdir -p /data/private && chown node:node /data/private
COPY --from=production /app/node_modules ./node_modules
COPY --from=build /app/build ./
USER node
CMD ["node", "bin/server.js"]
