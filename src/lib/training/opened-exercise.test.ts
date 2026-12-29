import { expect, it } from 'vitest';
import { asShownNow } from './opened-exercise.js';

const bench = { exerciseId: 'bench', exerciseNote: '' };

it('follows the note of the Exercise that was opened', () => {
	const now = { exerciseId: 'bench', exerciseNote: 'Seat 4' };
	expect(asShownNow(bench, [now])).toBe(now);
});

it('stays with the opened Exercise when a Swap put another one in its place', () => {
	expect(asShownNow(bench, [{ exerciseId: 'dumbbell', exerciseNote: 'Seat 3' }])).toBe(bench);
});

it('is nothing while nothing is opened', () => {
	expect(asShownNow(undefined, [bench])).toBeUndefined();
});
