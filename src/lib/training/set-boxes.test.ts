import { describe, expect, it } from 'vitest';
import { boxName } from './set-boxes.js';

describe('what a screen reader hears for a Set box', () => {
	it('is the Set alone when it is logged, also when last time is known', () => {
		const logged = { weight: '80', count: '7' };
		expect(boxName({ number: 1, logged, text: '80 × 7', last: '80 × 8' })).toBe('Set 1, 80 × 7');
	});

	it("says that last time's numbers are not logged", () => {
		expect(boxName({ number: 2, logged: undefined, text: '80 × 8', last: '80 × 8' })).toBe(
			'Set 2, not logged, last time 80 × 8'
		);
	});

	it('is "not logged" without numbers from last time', () => {
		expect(boxName({ number: 3, logged: undefined, text: '–' })).toBe('Set 3, not logged');
	});
});
