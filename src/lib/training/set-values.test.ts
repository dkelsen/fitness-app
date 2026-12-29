import { describe, expect, it } from 'vitest';
import { checkSet, setParts, setText } from './set-values.js';

describe('the values of a typed Set', () => {
	it.each([
		['20', '12', { weight: 20, count: 12 }],
		['22,5', '6.5', { weight: 22.5, count: 6.5 }],
		[' 20 ', ' 12 ', { weight: 20, count: 12 }],
		['.5', '8', { weight: 0.5, count: 8 }],
		['', '15', { weight: null, count: 15 }],
		['0', '15', { weight: null, count: 15 }],
		['0,00', '15', { weight: null, count: 15 }],
		['20.', '8,', { weight: 20, count: 8 }],
		['20.500', '8.50', { weight: 20.5, count: 8.5 }],
		['999,99', '998.5', { weight: 999.99, count: 998.5 }]
	])('reads weight "%s" and count "%s"', (weight, count, values) => {
		expect(checkSet({ weight, count }, false)).toEqual({ ok: true, values });
	});

	it.each(['1', '999', '45,0'])('reads %s seconds', (count) => {
		expect(checkSet({ weight: '', count }, true)).toMatchObject({ ok: true });
	});

	it.each([
		['.', 'Enter a number.'],
		['-20', 'Enter a number.'],
		['20kg', 'Enter a number.'],
		['1e3', 'Enter a number.'],
		['1.000,5', 'Enter a number.'],
		['0.001', 'Use 2 decimals at most.'],
		['1000.125', 'Use 999.99 or less.']
	])('refuses weight "%s": %s', (weight, problem) => {
		expect(checkSet({ weight, count: '8' }, false)).toEqual({
			ok: false,
			problem,
			problems: { weight: problem }
		});
	});

	it.each([
		['  ', false, 'Enter the reps.'],
		['  ', true, 'Enter the seconds.'],
		['x8', false, 'Enter a number.'],
		['-3', false, 'Enter a number.'],
		['.', true, 'Enter a number.'],
		['0.7', false, 'Use 1 or more.'],
		['0', true, 'Use 1 or more.'],
		['1000', true, 'Use 999 or less.']
	])('refuses count "%s" (timed: %s): %s', (count, timed, problem) => {
		expect(checkSet({ weight: '20', count }, timed)).toEqual({
			ok: false,
			problem,
			problems: { count: problem }
		});
	});

	it('refuses a huge paste at once', () => {
		const start = performance.now();
		expect(checkSet({ weight: `${'1'.repeat(100_000)}x`, count: '8' }, false)).toMatchObject({
			problems: { weight: 'Enter a number.' }
		});
		expect(performance.now() - start).toBeLessThan(500);
	});

	it('gives the problem of each field when both are bad', () => {
		expect(checkSet({ weight: '1000', count: '' }, false)).toEqual({
			ok: false,
			problem: 'Use 999.99 or less.',
			problems: { weight: 'Use 999.99 or less.', count: 'Enter the reps.' }
		});
	});
});

describe('the text of a Set', () => {
	it('says "BW" without a weight, and "s" for seconds', () => {
		expect(setText({ weight: 20, count: 12 }, false)).toBe('20 × 12');
		expect(setText({ weight: null, count: 45 }, true)).toBe('BW × 45 s');
	});

	it('has the weight and the count as separate parts', () => {
		expect(setParts({ weight: 20, count: 12 }, false)).toEqual({ weight: '20', count: '12' });
		expect(setParts({ weight: null, count: 45 }, true)).toEqual({ weight: 'BW', count: '45 s' });
	});
});
