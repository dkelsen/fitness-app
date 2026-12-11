# syntax=docker/dockerfile:1

# Install and build with pnpm, then copy the result into a small Node 24 image.
# The version (short commit SHA) and the build date are fixed here, at build time.
# Dokploy clones with --depth 1 and keeps .git, so `git rev-parse` works here;
# .dockerignore must not exclude .git. The values reach the app through Vite.

FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS build
RUN apk add --no-cache git
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
# Set APP_VERSION when the build folder has no .git (for example a local
# `docker build` from a git worktree). Otherwise the SHA comes from .git.
ARG APP_VERSION=""
RUN APP_VERSION="${APP_VERSION:-$(git rev-parse --short=7 HEAD)}" \
	&& test -n "$APP_VERSION" \
	&& export APP_VERSION \
	&& export APP_BUILD_DATE="$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
	&& echo "Building version $APP_VERSION at $APP_BUILD_DATE" \
	&& pnpm build

FROM base AS prod-deps
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY drizzle ./drizzle
COPY scripts/start.js ./scripts/start.js
COPY package.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
	CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Apply the migrations, then start the server. A failed migration exits non-zero.
CMD ["node", "scripts/start.js"]
