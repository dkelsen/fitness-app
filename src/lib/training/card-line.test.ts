import { describe, expect, it } from 'vitest';
import { cardLine } from './card-line.js';

describe('the line under the name of an Exercise on the logging page', () => {
	it('has the range and then the Exercise Note', () => {
		expect(cardLine({ range: '6–8 reps', exerciseNote: 'Seat 4' })).toBe('6–8 reps · Seat 4');
	});

	it('has only the range without a note', () => {
		expect(cardLine({ range: '30–45 s', exerciseNote: '' })).toBe('30–45 s');
	});
});
