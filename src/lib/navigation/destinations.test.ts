import { describe, expect, it } from 'vitest';
import { destinationOf, destinations, showsNavBar, showsResumeBar } from './destinations.js';

describe('the navigation destinations', () => {
	it('are the five top-level pages, in the order the navigation bar shows them', () => {
		expect(destinations.map((d) => d.label)).toEqual([
			'Home',
			'Programs',
			'Exercises',
			'Progress',
			'Settings'
		]);
	});

	it('each go to its own page', () => {
		expect(destinations.map((d) => d.href)).toEqual([
			'/',
			'/programs',
			'/exercises',
			'/progress',
			'/settings'
		]);
	});

	it('give the sync problem badge only to Settings', () => {
		expect(destinations.filter((d) => d.badge).map((d) => [d.id, d.badge])).toEqual([
			['settings', 'sync-problem']
		]);
	});

	it('find the destination a path is on or under, and Home for any other path', () => {
		expect(destinationOf('/exercises/all').id).toBe('exercises');
		expect(destinationOf('/settings').id).toBe('settings');
		expect(destinationOf('/').id).toBe('home');
		expect(destinationOf('/no-such-page/deeper').id).toBe('home');
	});
});

it.each([
	['/', true],
	['/programs', true],
	['/programs/0193b3a0-0000-7000-8000-000000000001', true],
	['/cycle-day', false],
	['/logging', false]
])('%s shows the navigation bar: %s', (path, shown) => {
	expect(showsNavBar(path)).toBe(shown);
});

it.each([
	['/', false],
	['/programs', true],
	['/exercises', true],
	['/programs/archived', false],
	['/exercises/all', false],
	['/no-such-page', false],
	['/progress', true],
	['/settings', true],
	['/cycle-day', false],
	['/logging', false]
])('%s shows the bar with Resume: %s', (path, shown) => {
	expect(showsResumeBar(path)).toBe(shown);
});
