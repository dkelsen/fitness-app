import { getTableColumns, getTableName, is } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { schema } from './index.js';
import { createTestDb, type TestDb } from './pglite.js';

describe('the test database', () => {
	let testDb: TestDb;

	beforeAll(async () => {
		testDb = await createTestDb();
	});

	afterAll(async () => {
		await testDb?.close();
	});

	it('has every table and column in the schema, also those with no migration yet', async () => {
		const expected = Object.values(schema as Record<string, unknown>)
			.filter((value): value is PgTable => is(value, PgTable))
			.flatMap((table) =>
				Object.values(getTableColumns(table)).map(
					(column) => `${getTableName(table)}.${column.name}`
				)
			)
			.sort();
		const result = await testDb.client.query<{ name: string }>(
			`select table_name || '.' || column_name as name from information_schema.columns
			 where table_schema = 'public'`
		);
		const actual = result.rows.map((row) => row.name);
		expect(expected).toContain('change_log.clock');
		expect(actual.sort()).toEqual(expected);
	});
});
