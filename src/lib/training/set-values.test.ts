import { describe, expect, it } from 'vitest';
import { setText, setValues } from './set-values.js';

describe('the values of a typed Set', () => {
	it.each([
		['20', '12', { weight: 20, count: 12 }],
		['22,5', '6.5', { weight: 22.5, count: 6.5 }],
		[' 20 ', ' 12 ', { weight: 20, count: 12 }],
		['.5', '8', { weight: 0.5, count: 8 }],
		['', '15', { weight: null, count: 15 }],
		['0', '15', { weight: null, count: 15 }]
	])('reads weight "%s" and count "%s"', (weight, count, values) => {
		expect(setValues({ weight, count })).toEqual(values);
	});

	it.each([
		['20', ''],
		['20', '0'],
		['20', '-3'],
		['.', '8'],
		['-20', '8'],
		['20kg', '8'],
		['1e3', '8'],
		['20', 'x8']
	])('refuses weight "%s" and count "%s"', (weight, count) => {
		expect(setValues({ weight, count })).toBeUndefined();
	});
});

describe('the text of a Set', () => {
	it('says "BW" without a weight, and "s" for seconds', () => {
		expect(setText({ weight: 20, count: 12 }, false)).toBe('20 × 12');
		expect(setText({ weight: null, count: 45 }, true)).toBe('BW × 45 s');
	});
});
