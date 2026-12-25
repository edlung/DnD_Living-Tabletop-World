# The studio (ADR 0126). Built from the repository's root, so that the packages are the lockfile's:
#   docker build -f apps/studio/deploy/Dockerfile -t ltw-studio .
FROM node:24-alpine AS packages
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/studio/package.json apps/studio/
RUN pnpm install --frozen-lockfile --prod --ignore-scripts --filter @ltw/studio

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /repo/apps/studio
COPY --from=packages /repo /repo
COPY apps/studio/src ./src
# The heroes, the codes and the ledger lie in a folder of the host.
RUN mkdir /data && chown node:node /data
USER node
CMD ["node", "src/main.ts"]
