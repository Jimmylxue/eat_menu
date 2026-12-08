FROM node:24-bookworm-slim AS build

WORKDIR /app
ENV NODE_ENV=development

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN npm install -g pnpm@10.33.2
COPY shared/package.json ./shared/package.json
COPY api/package.json ./api/package.json
COPY web/package.json ./web/package.json

RUN pnpm install --frozen-lockfile

COPY shared ./shared
COPY api ./api
COPY web ./web

RUN npm run build

FROM node:24-bookworm-slim AS prod-deps

WORKDIR /app
ENV NODE_ENV=production

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN npm install -g pnpm@10.33.2
COPY shared/package.json ./shared/package.json
COPY api/package.json ./api/package.json
COPY web/package.json ./web/package.json

RUN pnpm install --prod --frozen-lockfile

FROM node:24-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl tini \
  && rm -rf /var/lib/apt/lists/*

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/api/node_modules ./api/node_modules
COPY --from=prod-deps /app/shared/node_modules ./shared/node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/shared/package.json ./shared/package.json
COPY --from=build /app/shared/dist ./shared/dist
COPY --from=build /app/api/package.json ./api/package.json
COPY --from=build /app/api/dist ./api/dist
COPY --from=build /app/web/package.json ./web/package.json
COPY --from=build /app/web/dist ./web/dist
COPY docker-entrypoint.sh ./docker-entrypoint.sh

RUN chmod +x ./docker-entrypoint.sh \
  && mkdir -p /app/data/uploads

EXPOSE 3000

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["./docker-entrypoint.sh"]
