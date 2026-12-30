import fc from 'fast-check';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { formatClock } from '#lib/sync/clock.js';
import type { LoggedChange, SyncResponse } from '#lib/sync/protocol.js';
import { openStore } from '#lib/sync/store.js';
import { EXERCISE, exerciseLibrary, exerciseSafetyRule } from './exercises.js';
import { nothingLogged } from '#lib/testing/nothing-logged.js';

const PHONE = '0193b3a0-0000-7000-8000-000000000001';
const LAPTOP = '0193b3a0-0000-7000-8000-000000000002';
const IDS = [
	'0193b3a0-0000-7000-9000-000000000001',
	'0193b3a0-0000-7000-9000-000000000002',
	'0193b3a0-0000-7000-9000-000000000003'
];

const fieldAndValue: fc.Arbitrary<[string, unknown]> = fc.oneof(
	fc.tuple(fc.constant('name'), fc.constantFrom('Belt Squat', 'Hack Squat', 'Leg Press')),
	fc.tuple(fc.constant('primaryMuscle'), fc.constant('quads')),
	fc.tuple(fc.constantFrom('archived', 'deleted'), fc.boolean())
);

const anyChanges = fc
	.uniqueArray(
		fc.record({
			fieldAndValue,
			recordId: fc.constantFrom(...IDS),
			wall: fc.integer({ min: 1_800_000_000_000, max: 1_800_000_000_003 }),
			counter: fc.integer({ min: 0, max: 9 }),
			deviceId: fc.constantFrom(PHONE, LAPTOP)
		}),
		{ selector: (c) => `${c.wall}:${c.counter}:${c.deviceId}`, minLength: 1, maxLength: 20 }
	)
	.map((changes) =>
		changes.map(({ fieldAndValue: [field, value], wall, counter, ...change }, i): LoggedChange => ({
			...change,
			field,
			value,
			recordType: EXERCISE.name,
			changeId: `0193b3a0-0000-7000-a000-${String(i).padStart(12, '0')}`,
			clock: formatClock(wall, counter, change.deviceId),
			seq: i + 1
		}))
	);

const scenario = anyChanges.chain((changes) =>
	fc.tuple(
		fc.constant(changes),
		fc.shuffledSubarray(changes, { minLength: changes.length, maxLength: changes.length }),
		fc.array(fc.nat(), { maxLength: 3 }),
		fc.subarray(IDS)
	)
);

async function shownAfter(batches: LoggedChange[][], referred: readonly string[]) {
	let round = 0;
	const fetch = () => {
		const changes = batches[round] ?? [];
		round += 1;
		const answer: SyncResponse = {
			changes,
			nextSeq: round,
			more: round < batches.length,
			restoreNumber: 0,
			changeLogId: '0193b3a0-0000-7000-8000-0000000010a0',
			freshStart: false
		};
		return Promise.resolve(Response.json(answer));
	};
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: [] }],
		fetch,
		safetyRules: {
			[EXERCISE.name]: exerciseSafetyRule(() => Promise.resolve(new Set(referred)))
		}
	});
	try {
		await store.sync();
		return await exerciseLibrary(store, nothingLogged).list();
	} finally {
		store.close();
	}
}

describe('the safety rule of Exercises', () => {
	it('gives the same Exercises for the same changes in any order and any batches', async () => {
		await fc.assert(
			fc.asyncProperty(scenario, async ([changes, shuffled, cuts, referred]) => {
				const ends = [...cuts.map((cut) => cut % (shuffled.length + 1)), shuffled.length];
				const batches: LoggedChange[][] = [];
				let start = 0;
				for (const end of ends.sort((a, b) => a - b)) {
					batches.push(shuffled.slice(start, end));
					start = end;
				}

				expect(await shownAfter(batches, referred)).toEqual(await shownAfter([changes], referred));
			}),
			{ numRuns: 60 }
		);
	});

	it('shows no two Exercises with the same name, and keeps the name set first plain', async () => {
		await fc.assert(
			fc.asyncProperty(scenario, async ([changes, , , referred]) => {
				const shown = (await shownAfter([changes], referred)).filter(({ name }) => name);
				const names = shown.map(({ name }) => name.toLowerCase());

				expect(new Set(names).size).toBe(names.length);
				for (const { name, storedName } of shown) {
					if (storedName !== undefined)
						expect([`${storedName} (2)`, `${storedName} (3)`]).toContain(name);
				}
				for (const stored of new Set(shown.map((e) => e.storedName ?? e.name))) {
					expect(shown.filter((e) => e.name === stored)).toHaveLength(1);
				}
			}),
			{ numRuns: 60 }
		);
	});
});
