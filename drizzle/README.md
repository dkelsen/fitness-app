<!--
  MIGRATIONS ARE ADDITIVE ONLY.
  A migration can add tables and columns. It must never drop or rename a table or a column,
  and never change a column's type. The old container keeps running while the new one
  migrates, and if a deploy fails Dokploy keeps the old container running, so the old code
  must still work with the new schema.
-->

# Migrations

Drizzle Kit generates the files in this folder from `src/lib/server/db/schema.ts`. Do not edit a migration after it is merged.

**Migrations are additive only.** Add tables and columns. Never drop or rename a table or a column, and never change the type of a column. The previous version of the app must still work with the new schema: it keeps running while the new container migrates, and it stays running if the deploy fails.

- To make a migration after a schema change, run `pnpm db:generate`.
- The container applies the migrations when it starts, before the server accepts requests (`scripts/start.js`). If a migration fails, the container exits with an error and the server does not start.
- Vitest applies the migrations to an empty PGlite database (`src/lib/server/db/migrations.test.ts`).
