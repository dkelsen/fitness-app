// The Device database on its own: merging changes into the record tables, and building
// them again from the log. Every order of the same changes must give the same records.
import fc from 'fast-check';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { formatClock } from './clock.js';
import { DeviceDb, type StoredChange } from './database.js';
import { merge } from './merge.js';

const PHONE = '0193b3a0-0000-7000-8000-000000000001';
const LAPTOP = '0193b3a0-0000-7000-8000-000000000002';
const NOTES = ['0193b3a0-0000-7000-9000-000000000001', '0193b3a0-0000-7000-9000-000000000002'];

const note = { name: 'note', fields: ['text', 'pinned'] };

let opened = 0;

async function openDb(): Promise<DeviceDb> {
	opened += 1;
	const db = new DeviceDb({
		name: `database-test-${opened}`,
		recordTypes: [note],
		schemaVersion: 1,
		indexedDB: new IDBFactory(),
		IDBKeyRange
	});
	await db.open();
	return db;
}

/** The record tables and the clock of `db`, to compare two Devices. */
async function contents(db: DeviceDb) {
	return {
		notes: await db.records('note').toArray(),
		clock: await db.getMeta('clock')
	};
}

// Changes of two notes, often on the same field and the same ms. Some are of a field or a
// record type this Device doesn't register: they must stay out of the record tables.
const anyChanges = fc
	.uniqueArray(
		fc.record({
			recordType: fc.constantFrom('note', 'note', 'note', 'exercise'),
			recordId: fc.constantFrom(...NOTES),
			field: fc.constantFrom('text', 'pinned', 'deleted', 'colour'),
			value: fc.oneof(fc.string({ maxLength: 5 }), fc.integer(), fc.boolean()),
			wall: fc.integer({ min: 1_800_000_000_000, max: 1_800_000_000_003 }),
			counter: fc.integer({ min: 0, max: 17 }),
			deviceId: fc.constantFrom(PHONE, LAPTOP)
		}),
		{ selector: (c) => `${c.wall}:${c.counter}:${c.deviceId}`, minLength: 1, maxLength: 25 }
	)
	.map((changes) =>
		changes.map(({ wall, counter, ...change }, i): StoredChange => ({
			...change,
			changeId: `0193b3a0-0000-7000-a000-${String(i).padStart(12, '0')}`,
			clock: formatClock(wall, counter, change.deviceId)
		}))
	);

/** Changes, and the same changes again in batches of another order, with some sent twice. */
const changesAndDeliveries = anyChanges.chain((changes) =>
	fc.tuple(
		fc.constant(changes),
		fc.shuffledSubarray(changes, { minLength: changes.length, maxLength: changes.length }),
		fc.array(fc.constantFrom(...changes), { maxLength: 5 }),
		fc.array(fc.nat(), { maxLength: 4 })
	)
);

describe('the Device database', () => {
	it('gives the same records and clock for the same changes in any order, in any batches, with replays', async () => {
		await fc.assert(
			fc.asyncProperty(changesAndDeliveries, async ([changes, shuffled, replays, cuts]) => {
				const inOrder = await openDb();
				const delivered = await openDb();
				try {
					await inOrder.transaction('rw', inOrder.tables, () => inOrder.applyChanges(changes));
					const deliveries = [...shuffled, ...replays];
					const ends = [...cuts.map((cut) => cut % (deliveries.length + 1)), deliveries.length];
					let start = 0;
					for (const end of ends.sort((a, b) => a - b)) {
						const batch = deliveries.slice(start, end);
						await delivered.transaction('rw', delivered.tables, () =>
							delivered.applyChanges(batch)
						);
						start = end;
					}

					expect(await contents(delivered)).toEqual(await contents(inOrder));
				} finally {
					inOrder.close();
					delivered.close();
				}
			}),
			{ numRuns: 60 }
		);
	});

	it('builds again from the log the same records as merging the changes one by one', async () => {
		await fc.assert(
			fc.asyncProperty(changesAndDeliveries, async ([changes, shuffled]) => {
				const oneByOne = await openDb();
				const rebuilt = await openDb();
				try {
					for (const change of shuffled) {
						await oneByOne.transaction('rw', oneByOne.tables, () =>
							oneByOne.applyChanges([change])
						);
					}
					// Records the log doesn't hold must go: a rebuild starts from the log alone.
					await rebuilt.transaction('rw', rebuilt.tables, async () => {
						await rebuilt.applyChanges([
							{
								...changes[0],
								recordId: NOTES[0],
								field: 'text',
								clock: formatClock(9e12, 0, PHONE)
							}
						]);
						await rebuilt.rebuildFrom(changes);
					});

					expect((await contents(rebuilt)).notes).toEqual((await contents(oneByOne)).notes);
					expect(await rebuilt.changes.count()).toBe(changes.length);
				} finally {
					oneByOne.close();
					rebuilt.close();
				}
			}),
			{ numRuns: 60 }
		);
	});

	it('keeps in the record tables only what merge keeps of the registered fields', async () => {
		await fc.assert(
			fc.asyncProperty(anyChanges, async (changes) => {
				const db = await openDb();
				try {
					await db.transaction('rw', db.tables, () => db.applyChanges(changes));
					const known = changes.filter(
						(c) => c.recordType === 'note' && ['text', 'pinned', 'deleted'].includes(c.field)
					);
					const expected = Object.entries(merge({}, known).note ?? {}).map(([id, fields]) => ({
						id,
						fields
					}));

					expect(await db.records('note').toArray()).toEqual(
						expected.sort((a, b) => (a.id < b.id ? -1 : 1))
					);
					expect(await db.getMeta('clock')).toBe(
						changes
							.map((c) => c.clock)
							.sort()
							.at(-1)
					);
				} finally {
					db.close();
				}
			}),
			{ numRuns: 60 }
		);
	});
});
