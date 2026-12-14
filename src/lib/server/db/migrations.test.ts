import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { createTestDb } from './pglite.js';

describe('migrations', () => {
	it('apply cleanly to an empty database', async () => {
		const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8')) as {
			entries: unknown[];
		};
		const { client, close } = await createTestDb();
		try {
			const applied = await client.query('select hash from drizzle.__drizzle_migrations');
			expect(journal.entries.length).toBeGreaterThan(0);
			expect(applied.rows).toHaveLength(journal.entries.length);
		} finally {
			await close();
		}
		// Starting PGlite takes seconds while other test files keep the CPU busy.
	}, 15_000);
});
