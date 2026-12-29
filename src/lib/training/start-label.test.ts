import { describe, expect, it } from 'vitest';
import { blockerOf } from './state.js';
import { labelOnCard, labelOnPage, outcomeOf } from './start-label.js';

const day = { week: 1, day: 2, name: 'Pull', exercises: 3, state: 'open' } as const;
const inProgress = { cycleId: 'cycle', week: 1, day: 2, name: 'Pull' };

describe('the button on a card of Home', () => {
	it('is Start on the next Cycle Day only, and only with an Exercise', () => {
		expect(labelOnCard({ ...day, state: 'next' }, undefined)).toBe('Start');
		expect(labelOnCard({ ...day, state: 'next', exercises: 0 }, undefined)).toBeUndefined();
		expect(labelOnCard(day, undefined)).toBeUndefined();
		expect(labelOnCard({ ...day, state: 'skipped' }, undefined)).toBeUndefined();
	});

	it('is Resume on the Cycle Day in progress only', () => {
		expect(labelOnCard(day, inProgress)).toBe('Resume');
		expect(labelOnCard({ ...day, state: 'next' }, inProgress)).toBe('Resume');
		expect(labelOnCard({ ...day, week: 2 }, inProgress)).toBeUndefined();
		expect(labelOnCard({ ...day, day: 3 }, inProgress)).toBeUndefined();
	});
});

describe('the button on the Cycle Day page', () => {
	it('is Resume in progress, Start when it can start, and else not there', () => {
		expect(labelOnPage({ inProgress: true, canStart: false })).toBe('Resume');
		expect(labelOnPage({ inProgress: false, canStart: true })).toBe('Start');
		expect(labelOnPage({ inProgress: false, canStart: false })).toBeUndefined();
	});
});

describe('a skipped Cycle Day', () => {
	it('shows as skipped, but not while it is in progress', () => {
		expect(outcomeOf('skipped', false)).toBe('Skipped');
		expect(outcomeOf('skipped', true)).toBeUndefined();
		expect(outcomeOf('open', false)).toBeUndefined();
	});
});

describe('a done Cycle Day', () => {
	it('shows as done, but not while it is in progress', () => {
		expect(outcomeOf('done', false)).toBe('Done');
		expect(outcomeOf('done', true)).toBeUndefined();
	});

	it('has no button', () => {
		expect(labelOnCard({ ...day, state: 'done' }, undefined)).toBeUndefined();
	});
});

describe('the Lifting Session that blocks a Cycle Day', () => {
	const place = { cycleId: 'cycle', week: 1, day: 2 };

	it('is the one in progress on another Cycle Day', () => {
		expect(blockerOf({ ...place, day: 3 }, inProgress)).toBe(inProgress);
		expect(blockerOf(place, inProgress)).toBeUndefined();
		expect(blockerOf(place, undefined)).toBeUndefined();
	});
});
