import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { schema } from '../server/db/index.js';
import { createTestDb, type TestDb } from '../server/db/pglite.js';

export type DataDir = File | Blob;

let template: Promise<DataDir> | undefined;

async function dumpOfTestDb() {
	const testDb = await createTestDb();
	const dump = await testDb.client.dumpDataDir('none');
	await testDb.close();
	return dump;
}

export function migratedDataDir(): Promise<DataDir> {
	template ??= dumpOfTestDb();
	return template;
}

export async function freshTestDb(dataDir?: DataDir): Promise<TestDb> {
	const client = new PGlite({ loadDataDir: dataDir ?? (await migratedDataDir()) });
	return { db: drizzle(client, { schema }), client, close: () => client.close() };
}
