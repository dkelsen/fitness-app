import { beforeEach, describe, expect, it } from 'vitest';
import { keepDraft, resetKeptDrafts, takeKeptDraft } from './kept-draft.js';

const kept = {
	key: 'new',
	draft: { name: 'Zottman Curl', primaryMuscle: undefined, secondaryMuscles: [], timed: false },
	tried: true
};

describe('kept draft', () => {
	beforeEach(() => resetKeptDrafts());

	it('gives the draft back once, to the same key', () => {
		keepDraft(kept);
		expect(takeKeptDraft('new')).toEqual(kept);
		expect(takeKeptDraft('new')).toBeUndefined();
	});

	it('drops the draft when another key asks for it', () => {
		keepDraft(kept);
		expect(takeKeptDraft('other')).toBeUndefined();
		expect(takeKeptDraft('new')).toBeUndefined();
	});

	it('keeps nothing after a reset', () => {
		keepDraft(kept);
		resetKeptDrafts();
		expect(takeKeptDraft('new')).toBeUndefined();
	});
});
