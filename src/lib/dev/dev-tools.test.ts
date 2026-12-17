import { describe, expect, it } from 'vitest';
import { DEV_REFERRED_KEY, devReferredIds, setDevReferred, withDevReferred } from './dev-tools.js';

function memory(initial?: string) {
	const values = new Map<string, string>();
	if (initial !== undefined) values.set(DEV_REFERRED_KEY, initial);
	return {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => void values.set(key, value)
	};
}

describe('the dev "used" flag', () => {
	it('marks no Exercise as used at first', () => {
		expect(devReferredIds(memory())).toEqual(new Set());
	});

	it('marks an Exercise as used, and clears the mark', () => {
		const storage = memory();
		setDevReferred(storage, 'a', true);
		setDevReferred(storage, 'b', true);
		expect(devReferredIds(storage)).toEqual(new Set(['a', 'b']));
		setDevReferred(storage, 'a', false);
		expect(devReferredIds(storage)).toEqual(new Set(['b']));
	});

	it('ignores a stored value that is not a list of ids', () => {
		expect(devReferredIds(memory('not json'))).toEqual(new Set());
		expect(devReferredIds(memory('{"a":1}'))).toEqual(new Set());
		expect(devReferredIds(memory('["a",2]'))).toEqual(new Set(['a']));
	});

	it('makes a marked Exercise referred to, and keeps what the real rule says', () => {
		const storage = memory();
		const referred = withDevReferred((id) => id === 'real', storage);
		expect(referred('real')).toBe(true);
		expect(referred('a')).toBe(false);
		setDevReferred(storage, 'a', true);
		expect(referred('a')).toBe(true);
	});
});
