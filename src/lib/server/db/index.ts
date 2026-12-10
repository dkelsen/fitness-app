import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema.js';

export { schema };

/** The app's database. Production uses postgres.js, tests use PGlite; both fit this type. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** The folder with the Drizzle migrations, relative to the project root. */
export const migrationsFolder = 'drizzle';

/**
 * Connects to Postgres at `url` (the `DATABASE_URL`) with postgres.js. The pool holds up to
 * 10 connections. The end-to-end tests set PGMAX=1: PGlite's socket server mixes up
 * queries that arrive on several connections at once.
 */
export function createPostgresDb(url: string): { db: Db; close: () => Promise<void> } {
	const client = postgres(url, { onnotice: () => {} });
	return { db: drizzle(client, { schema }), close: () => client.end() };
}
