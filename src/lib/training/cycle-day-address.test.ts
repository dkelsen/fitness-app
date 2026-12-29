import { expect, it } from 'vitest';
import { placeIn, searchOf } from './cycle-day-address.js';

it('names a Cycle Day in the address, and reads it back', () => {
	const place = { cycleId: '0193b3a0-0000-7000-8000-000000000001', week: 3, day: 2 };
	const search = searchOf(place);
	expect(search).toBe('cycle=0193b3a0-0000-7000-8000-000000000001&week=3&day=2');
	expect(placeIn(new URLSearchParams(search))).toEqual(place);
});

it('names the result that a redo replaces', () => {
	const place = { cycleId: 'cycle', week: 3, day: 2, redoOf: 'a & b' };
	const search = searchOf(place);
	expect(search).toBe('cycle=cycle&week=3&day=2&redo=a%20%26%20b');
	expect(placeIn(new URLSearchParams(search))).toEqual(place);
});

it('reads an address without a Cycle Day as no place in a Cycle', () => {
	expect(placeIn(new URLSearchParams())).toEqual({ cycleId: '', week: 0, day: 0 });
});
