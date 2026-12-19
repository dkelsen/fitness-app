import { PGlite } from '@electric-sql/pglite';
import { pushSchema } from 'drizzle-kit/api';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { migrationsFolder, schema, type Db } from './index.js';

export interface TestDb {
	db: Db;
	client: PGlite;
	close: () => Promise<void>;
}

export async function createMigratedDb(): Promise<TestDb> {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	await migrate(db, { migrationsFolder });
	return { db, client, close: () => client.close() };
}

export async function createTestDb(): Promise<TestDb> {
	const testDb = await createMigratedDb();
	const push = await pushSchema(schema, drizzle(testDb.client));
	await push.apply();
	return testDb;
}
