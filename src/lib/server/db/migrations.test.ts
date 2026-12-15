import { readFile } from 'node:fs/promises';
import type { PGlite } from '@electric-sql/pglite';
import { pushSchema } from 'drizzle-kit/api';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';
import { schema } from './index.js';
import { createMigratedDb, createTestDb } from './pglite.js';

/** Every `table.column` in the public schema, plus each table on its own as `table`. */
async function tablesAndColumns(client: PGlite): Promise<string[]> {
	const result = await client.query<{ table_name: string; column_name: string }>(
		`select table_name, column_name from information_schema.columns where table_schema = 'public'`
	);
	const tables = result.rows.map((row) => row.table_name);
	const columns = result.rows.map((row) => `${row.table_name}.${row.column_name}`);
	return [...new Set([...tables, ...columns])];
}

describe('migrations', () => {
	it('apply cleanly to an empty database', async () => {
		const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8')) as {
			entries: unknown[];
		};
		const { client, close } = await createMigratedDb();
		try {
			const applied = await client.query('select hash from drizzle.__drizzle_migrations');
			expect(journal.entries.length).toBeGreaterThan(0);
			expect(applied.rows).toHaveLength(journal.entries.length);
		} finally {
			await close();
		}
		// Starting PGlite takes seconds while other test files keep the CPU busy.
	}, 15_000);

	it('every table in the schema has a migration', async () => {
		const migrated = await createMigratedDb();
		const full = await createTestDb();
		try {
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
		} finally {
			await migrated.close();
			await full.close();
		}
	}, 15_000);

	it('leave nothing of the schema for push to do', async () => {
		// Push compares the whole schema (tables, columns, types, defaults, nullability,
		// indexes, constraints) with a database that has only the migrations. What it would
		// do is a preview of the migration that is still missing.
		const migrated = await createMigratedDb();
		try {
			const { statementsToExecute } = await pushSchema(schema, drizzle(migrated.client));
			const message =
				'No migration yet for these statements:\n' +
				statementsToExecute.map((statement) => `  ${statement}`).join('\n') +
				'\nThe Owner approves the schema, then runs the generate script.';
			expect(statementsToExecute, message).toEqual([]);
		} finally {
			await migrated.close();
		}
	}, 15_000);
});
