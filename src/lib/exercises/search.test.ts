import { describe, expect, it } from 'vitest';
import { oneEditApart } from './search.js';

describe('oneEditApart', () => {
	it.each([
		['bench', 'bench', true],
		['', '', true],
		['bench', 'bemch', true],
		['bench', 'bnech', true],
		['bench', 'benc', true],
		['benc', 'bench', true],
		['bench', 'bench!', true],
		['bench', 'benches', false],
		['benches', 'bench', false],
		['abcd', 'xacd', false],
		['abcd', 'bxcd', false],
		['ab', 'ba', true],
		['bench', 'xbench', true],
		['xbench', 'bench', true],
		['bench', 'hcneb', false],
		['bench', 'bnecx', false],
		['bench', 'bxnch', true],
		['bench', 'bexxh', false]
	])('%j and %j: %j', (a, b, expected) => {
		expect(oneEditApart(a, b)).toBe(expected);
	});
});
