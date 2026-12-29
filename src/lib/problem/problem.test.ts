import { beforeEach, describe, expect, it, vi } from 'vitest';
import { itemAction } from '#lib/exercises/item-action.js';
import { startUnlessBlocked } from '#lib/training/start-unless-blocked.js';
import { finishFirst } from './finish-first.js';
import { closeProblem, currentProblem, showRefused } from './problem.svelte.js';

const push = { cycleId: 'c', week: 1, day: 1, name: 'Push' };
const asks = (step: string) => ({
	headline: 'Finish your Lifting Session first',
	text: `Push is still in progress. Finish it before you ${step}.`,
	inProgress: push
});

beforeEach(closeProblem);

describe('a refused step', () => {
	it('asks to finish the Lifting Session that is in progress', () => {
		showRefused("Couldn't end the Cycle", finishFirst(push, 'end the Cycle'));
		expect(currentProblem()).toEqual(asks('end the Cycle'));
	});

	it('shows any other problem under its own headline', () => {
		showRefused("Couldn't end the Cycle", { problem: 'Not saved.' });
		expect(currentProblem()).toEqual({ headline: "Couldn't end the Cycle", text: 'Not saved.' });
	});
});

it('an Archive, by menu or swipe, asks to finish first and reports that it did not run', async () => {
	const refused = () => Promise.resolve(finishFirst(push, 'archive Push Pull Legs'));
	const library = {
		actionFor: () => 'archive' as const,
		remove: refused,
		archive: refused,
		restore: refused,
		undoRestore: refused
	};
	expect(await itemAction(library, { id: 'p', name: 'Push Pull Legs' }).run()).toBe(false);
	expect(currentProblem()).toEqual(asks('archive Push Pull Legs'));
});

describe('a tap on Start', () => {
	const tap = () => ({ preventDefault: vi.fn() });

	it('stays on the page and asks to finish first', () => {
		const event = tap();
		startUnlessBlocked(push, 'Pull')(event as unknown as MouseEvent);
		expect(event.preventDefault).toHaveBeenCalledOnce();
		expect(currentProblem()).toEqual(asks('start Pull'));
	});

	it('follows its link when nothing is in progress', () => {
		const event = tap();
		startUnlessBlocked(undefined, 'Pull')(event as unknown as MouseEvent);
		expect(event.preventDefault).not.toHaveBeenCalled();
		expect(currentProblem()).toBeUndefined();
	});
});
