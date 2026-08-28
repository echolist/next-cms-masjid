# Masjid CMS (scaffold)

Initial monorepo scaffold generated from `PRD-01.md`.

Quick start (requires pnpm, Node.js, PostgreSQL):

```bash
cp .env.example .env
pnpm install
pnpm --filter @masjid/database run prisma:generate
pnpm --filter @masjid/database run migrate:dev
pnpm --filter @masjid/database run seed
```

Files created:
- `packages/database/prisma/schema.prisma` — Prisma schema
- `packages/database/prisma/seed.ts` — basic seed
- workspace `pnpm-workspace.yaml` and package.json
