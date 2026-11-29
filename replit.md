# STARLIGHTER

Cozy retro sci-fi canvas action RPG with salvage runs, an upgradeable space shop, local save slots and optional Firebase cloud features.

## Current project constraints

- The current PC-redesign work was rolled back from the main game. Keep the original fixed shop render scale and lighting; do not restore the redesigned loading screen, lighting or vignette without a new request.
- New astronaut art must show **no face or skin**: opaque visor, sealed suit and gloves, including future poses/animations.
- Start with [HANDOFF.md](HANDOFF.md) and [legacy art archive](artifacts/starlighter/docs/legacy-art-archive.md). [PC redesign notes](artifacts/starlighter/docs/pc-redesign.md) are historical only.
- `?hdlab` and `?shoppreview` are disabled. Preserve their images and review data as archive material; do not integrate studies into production graphics without a new request.
- Older game graphics from the earlier art overhaul, including the captain's board, quarters and port, remain active and should not be reverted as part of the current rollback.
- The imported source, extensive game/art documentation, scripts and original tests are retained in `.migration-backup/`.
- The runnable game is `artifacts/starlighter/`; it retains the original canvas engine, not a React rewrite.
- Start the managed workflow `artifacts/starlighter: web`. Build with `pnpm --filter @workspace/starlighter run build`; resolution tests with `pnpm --filter @workspace/starlighter test`.
- `artifacts/starlighter/docs/shop-fullhd.md` records a retired visual study; the normal game no longer uses its extra render scale, lighting or vignette.
- The optional shared API/database scaffold is not the game's persistence layer. Do not replace the existing local/Firebase save system as part of graphics work.
- Image-generation credentials belong only in offline/server tooling, never in `VITE_*` variables or browser bundles.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
