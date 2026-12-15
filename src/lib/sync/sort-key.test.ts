// The sort key of a child record: a key between two others, so a list can be stored as records.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { keyBetween } from './sort-key.js';

/** Builds a list by inserting at `places`, and returns its keys in list order. */
function insertAll(places: number[]): string[] {
	const keys: string[] = [];
	for (const place of places) {
		const at = place % (keys.length + 1);
		keys.splice(at, 0, keyBetween(keys[at - 1], keys[at]));
	}
	return keys;
}

describe('the sort key', () => {
	it('makes a key for the first item of an empty list', () => {
		expect(keyBetween(undefined, undefined)).toMatch(/^[0-9A-Za-z]+$/);
	});

	it('makes a key strictly between its two inputs, also at the ends of the list', () => {
		fc.assert(
			fc.property(fc.array(fc.nat(), { minLength: 1, maxLength: 60 }), (places) => {
				const keys = insertAll(places);

				for (let i = 1; i < keys.length; i++) expect(keys[i - 1] < keys[i]).toBe(true);
				const first = keyBetween(undefined, keys[0]);
				const last = keyBetween(keys.at(-1), undefined);
				expect(first < keys[0]).toBe(true);
				expect(last > keys.at(-1)!).toBe(true);
				for (let i = 1; i < keys.length; i++) {
					const between = keyBetween(keys[i - 1], keys[i]);
					expect(keys[i - 1] < between && between < keys[i]).toBe(true);
				}
			})
		);
	});

	it('keeps making keys before the first item and after the last', () => {
		// 200 items added at the start, then 200 at the end (place i is the end of i items).
		const atStart = Array<number>(200).fill(0);
		const atEnd = Array.from({ length: 200 }, (_, i) => 200 + i);
		const keys = insertAll([...atStart, ...atEnd]);

		expect([...keys].sort()).toEqual(keys);
		expect(new Set(keys).size).toBe(400);
	});

	it('makes keys between two keys that are next to each other', () => {
		expect(keyBetween('a', 'b')).toMatch(/^a[0-9A-Za-z]+$/);
		expect(keyBetween('az', 'b') > 'az').toBe(true);
		expect(keyBetween('az', 'b') < 'b').toBe(true);
		expect(keyBetween('a', 'a1') > 'a').toBe(true);
		expect(keyBetween('a', 'a1') < 'a1').toBe(true);
		expect(keyBetween('a', 'a01') > 'a').toBe(true);
		expect(keyBetween('a', 'a01') < 'a01').toBe(true);
	});

	it('refuses inputs that are not in order', () => {
		expect(() => keyBetween('b', 'a')).toThrow('Sort key b is not before a');
		expect(() => keyBetween('a', 'a')).toThrow('Sort key a is not before a');
	});

	it.each(['', 'a0', 'a-b', 'é'])('refuses %j, which is not a sort key', (key) => {
		expect(() => keyBetween(key, undefined)).toThrow(`Not a sort key: ${JSON.stringify(key)}`);
		expect(() => keyBetween(undefined, key)).toThrow(`Not a sort key: ${JSON.stringify(key)}`);
	});
});
