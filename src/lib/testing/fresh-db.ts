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

export async function freshTestDb(dataDir?: DataDir): Promise<TestDb> {
	template ??= dumpOfTestDb();
	const client = new PGlite({ loadDataDir: dataDir ?? (await template) });
	return { db: drizzle(client, { schema }), client, close: () => client.close() };
}
