# syntax=docker/dockerfile:1.7

ARG NODE_IMAGE=node:24.24.0-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8

FROM ${NODE_IMAGE} AS check
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY tsconfig.json ./
COPY src ./src
COPY tests ./tests
RUN npm run typecheck && npm test

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
COPY --from=check /app/package.json ./
COPY --from=check /app/src ./src

ARG GIT_SHA=""
LABEL org.opencontainers.image.revision=$GIT_SHA

USER node
EXPOSE 8080
CMD ["node", "src/server.ts"]
