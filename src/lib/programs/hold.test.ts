import { get, writable } from 'svelte/store';
import { describe, expect, it } from 'vitest';
import { holdWhile } from './hold.js';

describe('a list held while its page leaves', () => {
	it('follows the live list while not held', () => {
		const live = writable(['Push', 'Pull']);
		const shown = holdWhile(live, () => false);
		live.set(['Push']);
		expect(get(shown)).toEqual(['Push']);
	});

	it('keeps the last list while held, so the page leaves as it was', () => {
		const live = writable(['Push', 'Pull']);
		let leaving = false;
		const shown = holdWhile(live, () => leaving);
		const seen: string[][] = [];
		const stop = shown.subscribe((value) => seen.push(value));
		leaving = true;
		live.set([]);
		expect(seen.at(-1)).toEqual(['Push', 'Pull']);
		stop();
	});
});
