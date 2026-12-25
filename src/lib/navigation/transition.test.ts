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

	it('slides forward from a list to an Exercise page, and back again', () => {
		for (const list of [
			'/exercises/all',
			'/exercises/added',
			'/exercises/archived',
			'/exercises/legs'
		]) {
			expect(pageTransition(list, '/exercises/abc')).toBe('forward');
			expect(pageTransition('/exercises/abc', list)).toBe('back');
		}
	});

	it('slides forward from the Exercises page, where search opens, to an Exercise page', () => {
		expect(pageTransition('/exercises', '/exercises/abc')).toBe('forward');
		expect(pageTransition('/exercises/abc', '/exercises')).toBe('back');
	});

	it('fades between two Exercise pages', () => {
		expect(pageTransition('/exercises/abc', '/exercises/def')).toBe('fade');
	});

	it('slides forward from the Archived Programs to a Program page, and back again', () => {
		expect(pageTransition('/programs/archived', '/programs/abc')).toBe('forward');
		expect(pageTransition('/programs/abc', '/programs/archived')).toBe('back');
		expect(pageTransition('/programs', '/programs/abc')).toBe('forward');
		expect(pageTransition('/programs/abc', '/programs')).toBe('back');
	});

	it('does nothing when the page stays the same', () => {
		expect(pageTransition('/exercises', '/exercises')).toBeUndefined();
	});
});
