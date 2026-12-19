import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema.js';

export { schema };

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export const migrationsFolder = 'drizzle';

export function createPostgresDb(url: string): { db: Db; close: () => Promise<void> } {
	const client = postgres(url, { onnotice: () => {} });
	return { db: drizzle(client, { schema }), close: () => client.end() };
}
