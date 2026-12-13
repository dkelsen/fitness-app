// `merge` on its own: a pure function from a state and changes to a new state.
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
