import { readFile } from 'node:fs/promises';
import type { PGlite } from '@electric-sql/pglite';
import { pushSchema } from 'drizzle-kit/api';
import { drizzle } from 'drizzle-orm/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { schema } from './index.js';
import { createMigratedDb, createTestDb, type TestDb } from './pglite.js';

async function tablesAndColumns(client: PGlite): Promise<string[]> {
	const result = await client.query<{ table_name: string; column_name: string }>(
		`select table_name, column_name from information_schema.columns where table_schema = 'public'`
	);
	const tables = result.rows.map((row) => row.table_name);
	const columns = result.rows.map((row) => `${row.table_name}.${row.column_name}`);
	return [...new Set([...tables, ...columns])];
}

describe('migrations', () => {
	let migrated: TestDb;
	let full: TestDb;

	beforeAll(async () => {
		[migrated, full] = await Promise.all([createMigratedDb(), createTestDb()]);
	});

	afterAll(async () => {
		await Promise.all([migrated?.close(), full?.close()]);
	});

	it('apply cleanly to an empty database', async () => {
		const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8')) as {
			entries: unknown[];
		};
		const applied = await migrated.client.query('select hash from drizzle.__drizzle_migrations');
		expect(journal.entries.length).toBeGreaterThan(0);
		expect(applied.rows).toHaveLength(journal.entries.length);
	});

	it('every table in the schema has a migration', async () => {
		const have = new Set(await tablesAndColumns(migrated.client));
		const tables = await tablesAndColumns(full.client);
		const missing = tables.filter((name) => !have.has(name)).sort();
		const missingTables = missing.filter((name) => !name.includes('.'));
		const missingColumns = missing.filter(
			(name) => name.includes('.') && !missingTables.includes(name.split('.')[0])
		);
		const message =
			`No migration yet for tables [${missingTables.join(', ')}] ` +
			`and columns [${missingColumns.join(', ')}]. ` +
			'The Owner approves the schema, then runs `pnpm db:generate`.';
		expect(missing, message).toEqual([]);
	});

	it('leave nothing of the schema for push to do', async () => {
		const { statementsToExecute } = await pushSchema(schema, drizzle(migrated.client));
		const message =
			'No migration yet for these statements:\n' +
			statementsToExecute.map((statement) => `  ${statement}`).join('\n') +
			'\nThe Owner approves the schema, then runs the generate script.';
		expect(statementsToExecute, message).toEqual([]);
	});
});
