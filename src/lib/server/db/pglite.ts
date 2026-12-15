// Tests only. An in-process Postgres (PGlite) with the full schema.
// No app code imports this file, so PGlite and Drizzle Kit stay out of the server build.
import { PGlite } from '@electric-sql/pglite';
import { pushSchema } from 'drizzle-kit/api';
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
 * Creates a new empty in-memory database with only the migrations in `drizzle/` applied,
 * as production gets it. Use it to check the migrations; for other tests use `createTestDb`.
 */
export async function createMigratedDb(): Promise<TestDb> {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	await migrate(db, { migrationsFolder });
	return { db, client, close: () => client.close() };
}

/**
 * Creates a new empty in-memory database with the full schema of `schema.ts`. It applies
 * the migrations first, then pushes what no migration has yet (a table the Owner has not
 * approved and generated a migration for). It writes no files.
 * PGlite takes a few hundred milliseconds to start: create one per test file
 * (`beforeAll`), not one per test.
 */
export async function createTestDb(): Promise<TestDb> {
	const testDb = await createMigratedDb();
	// Drizzle Kit's type wants a database without the relational schema: give it one.
	const push = await pushSchema(schema, drizzle(testDb.client));
	await push.apply();
	return testDb;
}
