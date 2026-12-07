FROM node:22-alpine AS base

WORKDIR /app
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
# corepack install reads the pinned version from "packageManager" and caches
# both the launcher and the native pnpm binary in this layer, so later stages
# reuse them instead of downloading pnpm again.
RUN corepack enable
COPY package.json ./
RUN corepack install && pnpm --version

FROM base AS dependencies

COPY pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM base AS builder

COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
# VITE_* values are embedded in the bundle at build time, so the platform must
# pass them as build arguments (Railway does it for declared ARGs).
ARG VITE_APP_NAME
ARG VITE_APP_URL
ARG VITE_API_URL
RUN pnpm rebuild && pnpm build

FROM nginxinc/nginx-unprivileged:1.29-alpine AS runner

# API_UPSTREAM is the API origin that /api/ is proxied to, e.g.
# http://backend.railway.internal:3001 on Railway's private network.
ENV API_UPSTREAM=http://host.docker.internal:3001 \
  NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
