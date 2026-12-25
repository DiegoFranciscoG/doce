# Se construye desde la raíz del repositorio: docker build -f apps/api/Dockerfile .
# Corre el servidor con workerd, el mismo motor de Cloudflare, y una base D1 local.
FROM node:26.15.1-bookworm-slim AS build
WORKDIR /src
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages packages
COPY apps/api apps/api
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --ignore-scripts --no-audit --no-fund --workspace @doce/api --include-workspace-root=false \
  && mkdir -p apps/mobile/dist apps/api/.wrangler \
  && echo '<!doctype html><title>doce</title><a href="/v1/openapi.json">/v1/openapi.json</a>' > apps/mobile/dist/index.html

FROM node:26.15.1-bookworm-slim
# Parches del sistema. npm y yarn vienen en la imagen base y aquí no se usan.
RUN apt-get update && apt-get upgrade -y --no-install-recommends \
  && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/* \
  && rm -rf /usr/local/lib/node_modules /opt/yarn-* /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg \
  && useradd --system --uid 10001 --create-home doce
# .wrangler ya existe y es de este usuario: el volumen con la base de datos hereda ese dueño.
COPY --from=build --chown=10001 /src /app
USER 10001
WORKDIR /app/apps/api
ENV CI=1 WRANGLER_SEND_METRICS=false
EXPOSE 8787
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8787/v1/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["sh", "-c", "node ../../node_modules/wrangler/bin/wrangler.js d1 migrations apply doce --local && exec node ../../node_modules/wrangler/bin/wrangler.js dev --ip 0.0.0.0 --port 8787 --var YOUTUBE_KEY:$YOUTUBE_KEY --var WEB_ORIGINS:\"$WEB_ORIGINS\""]
