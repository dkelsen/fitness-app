// Tests only. An in-process Postgres (PGlite) with every migration applied.
// No app code imports this file, so PGlite stays out of the server build.
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { migrationsFolder, schema, type Db } from './index.js';

export interface TestDb {
	/** The Drizzle database, typed like the production one. */
	db: Db;
	/** The raw PGlite client, for checks the app code has no query for. */
	client: PGlite;
	close: () => Promise<void>;
}

/**
 * Creates a new empty in-memory database and applies all migrations.
 * PGlite takes a few hundred milliseconds to start: create one per test file
 * (`beforeAll`), not one per test.
 */
export async function createTestDb(): Promise<TestDb> {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	await migrate(db, { migrationsFolder });
	return { db, client, close: () => client.close() };
}
