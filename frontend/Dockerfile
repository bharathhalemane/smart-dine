# syntax=docker/dockerfile:1
FROM node:22-alpine

WORKDIR /workspace

RUN corepack enable \
    && corepack prepare pnpm@12.23.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/admin/package.json apps/admin/package.json
COPY apps/customer/package.json apps/customer/package.json
COPY apps/staff/package.json apps/staff/package.json
COPY packages/api/package.json packages/api/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN pnpm install --frozen-lockfile

COPY . .

EXPOSE 5173 5174 5175

CMD ["pnpm", "--recursive", "--filter", "./apps/*", "--parallel", "run", "dev", "--", "--host", "0.0.0.0"]
