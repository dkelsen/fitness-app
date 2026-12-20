import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema.js';

export { schema };

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export const migrationsFolder = 'drizzle';

const ADAPTER_NODE_AFTER_HTTP_SERVER_CLOSED = 'sveltekit:shutdown';
const CLOSE_TIMEOUT_SECONDS = 5;

export function createPostgresDb(url: string): { db: Db; close: () => Promise<void> } {
	const client = postgres(url, { onnotice: () => {} });
	const endOnShutdown = () => void close();
	const close = () => {
		process.off(ADAPTER_NODE_AFTER_HTTP_SERVER_CLOSED, endOnShutdown);
		return client.end({ timeout: CLOSE_TIMEOUT_SECONDS });
	};
	process.once(ADAPTER_NODE_AFTER_HTTP_SERVER_CLOSED, endOnShutdown);
	return { db: drizzle(client, { schema }), close };
}
