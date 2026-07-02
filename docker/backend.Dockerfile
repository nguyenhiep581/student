# ---- Build stage ----
FROM node:22-slim AS builder
WORKDIR /app

# Enable pnpm via corepack.
RUN corepack enable

# Copy workspace manifests first for better layer caching.
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY shared/package.json ./shared/
COPY backend/package.json ./backend/

RUN pnpm install --frozen-lockfile

# Copy source and build.
COPY shared ./shared
COPY backend ./backend

RUN pnpm --filter shared build && pnpm --filter backend build

# ---- Runtime stage ----
FROM node:22-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY shared/package.json ./shared/
COPY backend/package.json ./backend/

# Install only production deps.
RUN pnpm install --frozen-lockfile --prod

# Copy built artifacts + migrations.
COPY --from=builder /app/shared/dist ./shared/dist
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/drizzle ./backend/drizzle
COPY --from=builder /app/backend/drizzle.config.ts ./backend/drizzle.config.ts
COPY backend/src ./backend/src

WORKDIR /app/backend

# Persist data + uploads.
RUN mkdir -p /app/data /app/uploads
VOLUME ["/app/data", "/app/uploads"]

EXPOSE 4000

# Run migrations then start the server.
CMD ["sh", "-c", "node dist/database/migrate.js && node dist/server.js"]
