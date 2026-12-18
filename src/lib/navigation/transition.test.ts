import { describe, expect, it } from 'vitest';
import { pageTransition } from './transition.js';

describe('the transition between two pages', () => {
	it('fades through when the top-level destination changes', () => {
		expect(pageTransition('/', '/programs')).toBe('fade');
		expect(pageTransition('/programs', '/')).toBe('fade');
		expect(pageTransition('/exercises/all', '/settings')).toBe('fade');
	});

	it('slides forward one level deeper under the same destination', () => {
		expect(pageTransition('/exercises', '/exercises/all')).toBe('forward');
		expect(pageTransition('/exercises/all', '/exercises/all/abc')).toBe('forward');
	});

	it('slides back one level up under the same destination', () => {
		expect(pageTransition('/exercises/all', '/exercises')).toBe('back');
		expect(pageTransition('/exercises/all/abc', '/exercises/all')).toBe('back');
	});

	it('fades between two pages at the same level of one destination', () => {
		expect(pageTransition('/exercises/all', '/exercises/archived')).toBe('fade');
	});

	it('does nothing when the page stays the same', () => {
		expect(pageTransition('/exercises', '/exercises')).toBeUndefined();
	});
});
