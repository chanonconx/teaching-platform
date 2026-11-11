# ---------- build ----------
FROM node:22-alpine AS build
RUN corepack enable && corepack prepare pnpm@10 --activate
WORKDIR /repo
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --filter api --frozen-lockfile
COPY apps/api apps/api
WORKDIR /repo/apps/api
RUN npx prisma generate && pnpm build

# ---------- runtime ----------
FROM node:22-alpine
RUN corepack enable && corepack prepare pnpm@10 --activate
WORKDIR /repo
ENV NODE_ENV=production
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --filter api --frozen-lockfile --prod
COPY --from=build /repo/apps/api/dist apps/api/dist
COPY --from=build /repo/apps/api/prisma apps/api/prisma
COPY --from=build /repo/node_modules/.pnpm/@prisma+client* /repo/node_modules/.pnpm/
WORKDIR /repo/apps/api
RUN npx prisma generate
EXPOSE 3000
# รัน migration ก่อน start (idempotent)
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
