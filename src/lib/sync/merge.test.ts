// `merge` on its own: a pure function from a state and changes to a new state.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { formatClock } from './clock.js';
import { merge, type FieldChange, type State } from './merge.js';

const PHONE = '0193b3a0-0000-7000-8000-000000000001';
const LAPTOP = '0193b3a0-0000-7000-8000-000000000002';
const NOTE = '0193b3a0-0000-7000-9000-000000000001';

function change(field: string, value: unknown, wall: number, deviceId = PHONE): FieldChange {
	return {
		recordType: 'note',
		recordId: NOTE,
		field,
		value,
		clock: formatClock(wall, 0, deviceId)
	};
}

describe('merge', () => {
	it('keeps, per field, the value of the change with the larger clock, in any order', () => {
		const early = change('text', 'early', 1000);
		const late = change('text', 'late', 2000);
		const pinned = change('pinned', true, 1500);
		const expected: State = {
			note: {
				[NOTE]: {
					text: { value: 'late', clock: late.clock },
					pinned: { value: true, clock: pinned.clock }
				}
			}
		};

		expect(merge({}, [early, late, pinned])).toEqual(expected);
		expect(merge({}, [late, pinned, early])).toEqual(expected);
		expect(merge(merge({}, [late]), [pinned, early])).toEqual(expected);
	});

	it('breaks a tie of wall time and counter with the device id', () => {
		const fromPhone = change('text', 'phone', 1000, PHONE);
		const fromLaptop = change('text', 'laptop', 1000, LAPTOP);

		expect(merge({}, [fromLaptop, fromPhone]).note[NOTE].text.value).toBe('laptop');
		expect(merge({}, [fromPhone, fromLaptop]).note[NOTE].text.value).toBe('laptop');
	});

	it('changes nothing when a change is applied twice', () => {
		const once = merge({}, [change('text', 'Bench', 1000)]);

		expect(merge(once, [change('text', 'Bench', 1000)])).toEqual(once);
	});

	it('leaves the state it was given unchanged', () => {
		const before = merge({}, [change('text', 'Bench', 1000), change('pinned', false, 1000)]);
		const copy = structuredClone(before);

		const after = merge(before, [change('text', 'Squat', 2000), change('other', 1, 2000)]);
		merge(after, [change('text', 'Row', 3000)]);

		expect(before).toEqual(copy);
		expect(after.note[NOTE].text.value).toBe('Squat');
	});

	it('keeps records of other types and ids as they are', () => {
		const other = '0193b3a0-0000-7000-9000-000000000002';
		const state = merge({}, [
			{ ...change('text', 'other note', 1000), recordId: other },
			{ ...change('name', 'Bench Press', 1000), recordType: 'exercise' }
		]);

		const after = merge(state, [change('text', 'Bench', 2000)]);

		expect(after.note[other]).toBe(state.note[other]);
		expect(after.exercise).toBe(state.exercise);
		expect(after.note[NOTE].text.value).toBe('Bench');
	});

	it('stores a field named __proto__ as data, not as a prototype', () => {
		const state = merge({}, [{ ...change('__proto__', { polluted: true }, 1000) }]);

		const fields = state.note[NOTE];
		expect(Object.keys(fields)).toEqual(['__proto__']);
		expect(Object.getPrototypeOf(fields)).toBe(Object.prototype);
		expect(({} as Record<string, unknown>).polluted).toBeUndefined();
	});
});

// Changes over a few records and fields, so that changes often meet on the same field.
// Each change has its own clock, as on real Devices: the device id and counter make it unique.
const anyChanges = fc.uniqueArray(
	fc.record({
		recordType: fc.constantFrom('note', 'exercise'),
		recordId: fc.constantFrom(NOTE, '0193b3a0-0000-7000-9000-000000000002'),
		field: fc.constantFrom('text', 'pinned', 'deleted'),
		value: fc.oneof(fc.string(), fc.integer(), fc.boolean(), fc.constant(null)),
		clock: fc
			.tuple(
				fc.integer({ min: 1000, max: 1005 }),
				fc.integer({ min: 0, max: 3 }),
				fc.constantFrom(PHONE, LAPTOP)
			)
			.map(([wall, counter, deviceId]) => formatClock(wall, counter, deviceId))
	}),
	{ selector: (change) => change.clock, maxLength: 30 }
);

/** Changes, and the same changes in another order. */
const changesTwoOrders = anyChanges.chain((changes) =>
	fc.tuple(
		fc.constant(changes),
		fc.shuffledSubarray(changes, { minLength: changes.length, maxLength: changes.length })
	)
);

describe('merge properties', () => {
	it('gives the same state for the same changes in any order', () => {
		fc.assert(
			fc.property(changesTwoOrders, ([changes, shuffled]) => {
				expect(merge({}, shuffled)).toEqual(merge({}, changes));
			})
		);
	});

	it('changes nothing when changes are applied again', () => {
		fc.assert(
			fc.property(changesTwoOrders, ([changes, again]) => {
				const once = merge({}, changes);

				expect(merge(once, again)).toEqual(once);
				expect(merge({}, [...changes, ...again])).toEqual(once);
			})
		);
	});

	it('gives the same state merging step by step as a full replay', () => {
		fc.assert(
			fc.property(anyChanges, fc.array(fc.nat(), { maxLength: 5 }), (changes, cuts) => {
				const ends = [...cuts.map((cut) => cut % (changes.length + 1)), changes.length];
				let stepByStep: State = {};
				let start = 0;
				for (const end of ends.sort((a, b) => a - b)) {
					stepByStep = merge(stepByStep, changes.slice(start, end));
					start = end;
				}

				expect(stepByStep).toEqual(merge({}, changes));
			})
		);
	});
});

/** The values of a state, without clocks, as pages would see them. */
function values(state: State) {
	return Object.fromEntries(
		Object.entries(state).map(([type, records]) => [
			type,
			Object.fromEntries(
				Object.entries(records).map(([id, fields]) => [
					id,
					Object.fromEntries(Object.entries(fields).map(([field, { value }]) => [field, value]))
				])
			)
		])
	);
}

/** A change of the note, with its clock written out in full. */
function logged(field: string, value: unknown, clock: string): FieldChange {
	return { recordType: 'note', recordId: NOTE, field, value, clock };
}

// Logs in the order the server got the changes, and the note they give.
const savedLogs: { name: string; log: FieldChange[]; shows: Record<string, unknown> }[] = [
	{
		name: 'the phone and the laptop changed the same note offline, and the laptop synced first',
		log: [
			logged('text', 'Bench 5x5', `001800000000000:0000:${PHONE}`),
			logged('text', 'Bench 5x3, laptop', `001800000060000:0000:${LAPTOP}`),
			logged('pinned', true, `001800000060000:0001:${LAPTOP}`),
			logged('text', 'Bench 5x5, phone', `001800000030000:0000:${PHONE}`)
		],
		shows: { text: 'Bench 5x3, laptop', pinned: true }
	},
	{
		name: 'the laptop clock was a year ahead, and the phone wrote after it saw that clock',
		log: [
			logged('text', 'laptop, clock ahead', `001831536000000:0000:${LAPTOP}`),
			logged('text', 'phone, written later', `001831536000000:0001:${PHONE}`),
			logged('text', 'phone, before it synced', `001800000000000:0000:${PHONE}`)
		],
		shows: { text: 'phone, written later' }
	},
	{
		name: 'the phone deleted the note while the laptop changed its text',
		log: [
			logged('text', 'Bench', `001800000000000:0000:${PHONE}`),
			logged('deleted', true, `001800000010000:0000:${PHONE}`),
			logged('text', 'Bench Press', `001800000020000:0000:${LAPTOP}`)
		],
		shows: { text: 'Bench Press', deleted: true }
	},
	{
		name: 'both Devices wrote in the same ms with the same counter, and the device id decides',
		log: [
			logged('text', 'laptop', `001800000000000:0000:${LAPTOP}`),
			logged('text', 'phone', `001800000000000:0000:${PHONE}`)
		],
		shows: { text: 'laptop' }
	}
];

describe('saved example logs', () => {
	it.each(savedLogs)('$name', ({ log, shows }) => {
		expect(values(merge({}, log))).toEqual({ note: { [NOTE]: shows } });
		expect(values(merge({}, [...log].reverse()))).toEqual({ note: { [NOTE]: shows } });
	});
});

// Starting records (ADR 0001): each field acts as if a change with the lowest clock set it.
const STARTING_CLOCK = formatClock(0, 0, '00000000-0000-0000-0000-000000000000');
const OTHER = '0193b3a0-0000-7000-9000-000000000002';

/** Starting values for both records of both types, on every field the changes use. */
function startingState(): State {
	const fields = () =>
		Object.fromEntries(
			['text', 'pinned', 'deleted'].map((field) => [
				field,
				{ value: `starting ${field}`, clock: STARTING_CLOCK }
			])
		);
	return {
		note: { [NOTE]: fields(), [OTHER]: fields() },
		exercise: { [NOTE]: fields(), [OTHER]: fields() }
	};
}

describe('merge properties of starting values and undelete', () => {
	it('lets any real change win over a starting value, and keeps the fields no change set', () => {
		fc.assert(
			fc.property(changesTwoOrders, ([changes, shuffled]) => {
				const start = startingState();
				const real = merge({}, changes);

				const merged = merge(start, shuffled);

				for (const [type, records] of Object.entries(start)) {
					for (const [id, fields] of Object.entries(records)) {
						for (const field of Object.keys(fields)) {
							const changed = real[type]?.[id]?.[field];
							expect(merged[type][id][field]).toEqual(changed ?? fields[field]);
						}
					}
				}
			})
		);
	});

	it('undeletes a record with a later `deleted = false`, keeping its other fields', () => {
		fc.assert(
			fc.property(anyChanges, (changes) => {
				const deleted = merge(startingState(), [
					...changes,
					{
						recordType: 'note',
						recordId: NOTE,
						field: 'deleted',
						value: true,
						clock: formatClock(2000, 0, PHONE)
					}
				]);

				const restored = merge(deleted, [
					{
						recordType: 'note',
						recordId: NOTE,
						field: 'deleted',
						value: false,
						clock: formatClock(3000, 0, LAPTOP)
					}
				]);

				expect(restored.note[NOTE].deleted.value).toBe(false);
				expect(restored.note[NOTE].text).toEqual(deleted.note[NOTE].text);
				expect(restored.note[NOTE].pinned).toEqual(deleted.note[NOTE].pinned);
				expect(restored.exercise).toEqual(deleted.exercise);
			})
		);
	});
});
