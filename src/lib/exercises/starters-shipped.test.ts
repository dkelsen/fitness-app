import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { StartingRecord } from '#lib/sync/store.js';
import { STARTER_EXERCISES, STARTING_EXERCISES } from './starters.js';

const shippedFile = resolve(import.meta.dirname, 'starters.shipped.jsonl');
const shipped: StartingRecord[] = readFileSync(shippedFile, 'utf8')
	.split('\n')
	.filter(Boolean)
	.map((line) => JSON.parse(line) as StartingRecord);

describe('the shipped starter Exercises', () => {
	it('are each still in starters.ts, with the same values', () => {
		const byId = new Map(STARTER_EXERCISES.map((starter) => [starter.id, starter]));
		for (const record of shipped) {
			expect(
				byId.get(record.id),
				`Starter ${record.id} (${String(record.fields.name)}) shipped. Never change or ` +
					'remove it: to fix a value, write a real change through the change log.'
			).toEqual(record);
		}
	});

	it('include every starter in starters.ts', () => {
		const shippedIds = new Set(shipped.map((record) => record.id));
		const missing = STARTER_EXERCISES.filter((starter) => !shippedIds.has(starter.id));
		expect(
			missing.map((starter) => JSON.stringify(starter)),
			'Add these lines to the end of starters.shipped.jsonl'
		).toEqual([]);
	});

	it('are each listed once', () => {
		const ids = shipped.map((record) => record.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('start with the shipped values, and only the retired Weighted Crunch deleted', () => {
		const retired = STARTING_EXERCISES.filter((record) => record.fields.deleted === true);
		expect(retired.map(({ id, fields }) => ({ id, name: fields.name }))).toEqual([
			{ id: 'b3ed0e55-62d5-4ad5-b2a9-0145e42a3350', name: 'Weighted Crunch' }
		]);
		const withoutDeleted = STARTING_EXERCISES.map(({ id, fields: { deleted: _, ...fields } }) => ({
			id,
			fields
		}));
		expect(withoutDeleted).toEqual(STARTER_EXERCISES);
	});
});
