import { beforeEach, describe, expect, it } from 'vitest';
import { forgetWeek, keepWeek, takeKeptWeek, weekToChoose } from './kept-week.js';

beforeEach(forgetWeek);

describe('the Cycle Week of the Cycle Day that was open', () => {
	it('is given once, so Home opened anew starts on the current week', () => {
		keepWeek({ cycleId: 'a', week: 3 });
		expect(takeKeptWeek()).toEqual({ cycleId: 'a', week: 3 });
		expect(takeKeptWeek()).toBeUndefined();
	});

	it('is gone after a skip', () => {
		keepWeek({ cycleId: 'a', week: 3 });
		forgetWeek();
		expect(takeKeptWeek()).toBeUndefined();
	});
});

describe('the Cycle Week that Home chooses', () => {
	const cycle = { id: 'a', currentWeek: 2, weeks: [[], [], []] };

	it('is the kept one of the same Cycle', () => {
		expect(weekToChoose({ cycleId: 'a', week: 3 }, cycle)).toBe(3);
		expect(weekToChoose({ cycleId: 'a', week: 1 }, cycle)).toBe(1);
	});

	it('follows the current week when nothing else was open', () => {
		expect(weekToChoose(undefined, cycle)).toBeUndefined();
		expect(weekToChoose({ cycleId: 'a', week: 2 }, cycle)).toBeUndefined();
	});

	it('is never one that the Cycle does not have, or one of another Cycle', () => {
		expect(weekToChoose({ cycleId: 'a', week: 4 }, cycle)).toBeUndefined();
		expect(weekToChoose({ cycleId: 'a', week: 0 }, cycle)).toBeUndefined();
		expect(weekToChoose({ cycleId: 'b', week: 3 }, cycle)).toBeUndefined();
	});
});
