# Multi-stage build alineado con luriun-api (Node 24 alpine + pnpm)
FROM node:24-alpine AS base

FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN npm install -g pnpm@10 && pnpm install --frozen-lockfile

FROM base AS builder
WORKDIR /app
RUN npm install -g pnpm@10
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN pnpm build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma

USER nestjs

EXPOSE 3002
ENV PORT=3002

# db push sincroniza el schema y CREA las tablas sin necesidad de archivos de
# migración (aún no los hay). Cuando el modelo se estabilice, se puede pasar a
# migraciones versionadas (prisma migrate) para trazabilidad en producción.
CMD ["sh", "-c", "npx prisma db push --accept-data-loss --skip-generate && exec node dist/main"]
