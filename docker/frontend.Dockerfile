# ---- Build stage ----
FROM node:22-slim AS builder
WORKDIR /app

RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY shared/package.json ./shared/
COPY frontend/package.json ./frontend/

RUN pnpm install --frozen-lockfile

COPY shared ./shared
COPY frontend ./frontend

RUN pnpm --filter shared build && pnpm --filter frontend build

# ---- Runtime stage: nginx serves the SPA ----
FROM nginx:alpine AS runtime

# SPA fallback config so client-side routing works.
RUN printf 'server {\n\
  listen 80;\n\
  server_name _;\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
  location / { try_files $uri $uri/ /index.html; }\n\
  location /api { proxy_pass http://backend:4000; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }\n\
  location /uploads { proxy_pass http://backend:4000; }\n\
}\n' > /etc/nginx/conf.d/default.conf

COPY --from=builder /app/frontend/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
