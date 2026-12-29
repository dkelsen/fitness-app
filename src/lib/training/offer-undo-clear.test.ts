import { beforeEach, describe, expect, it } from 'vitest';
import { closeProblem, currentProblem } from '#lib/problem/problem.svelte.js';
import {
	closeSnackbar,
	currentSnackbar,
	runSnackbarAction,
	showSnackbar
} from '#lib/snackbar/snackbar.svelte.js';
import { dropUndoClear, offerUndoClear } from './offer-undo-clear.js';
import type { UndoResult } from './training.js';

const cleared = { plannedExerciseId: 'planned', number: 2, setIds: ['set'], finishedCycle: false };
const FAILED: UndoResult = { ok: false, problem: 'Not saved.' };
const REFUSED: UndoResult = { ok: false, problem: 'Logged again.', final: true };

const answering = (result: UndoResult) => ({
	canUndoClear: () => Promise.resolve(result),
	undoClear: () => Promise.resolve(result)
});
const text = () => currentSnackbar()?.text;

beforeEach(() => {
	closeSnackbar();
	closeProblem();
});

describe('the snackbar with Undo after a clear', () => {
	it('goes after an Undo that works', async () => {
		offerUndoClear(answering({ ok: true }), 'Cable Fly', cleared);
		expect(text()).toBe('Cable Fly Set 2 cleared');
		await runSnackbarAction();
		expect(text()).toBeUndefined();
		expect(currentProblem()).toBeUndefined();
	});

	it.each([
		['comes back after a failed save', FAILED, 'Cable Fly Set 2 cleared'],
		['stays away after a refusal', REFUSED, undefined]
	])('%s, with the problem', async (_what, result, shown) => {
		offerUndoClear(answering(result), 'Cable Fly', cleared);
		await runSnackbarAction();
		expect(text()).toBe(shown);
		expect(currentProblem()).toMatchObject({ headline: "Couldn't undo" });
	});

	it.each([
		['goes when Undo would be refused', REFUSED, undefined],
		['stays while Undo works', { ok: true } as const, 'Cable Fly Set 2 cleared'],
		['stays when the Device could not check it', FAILED, 'Cable Fly Set 2 cleared']
	])('%s', async (_what, result, shown) => {
		offerUndoClear(answering(result), 'Cable Fly', cleared);
		await dropUndoClear(answering(result));
		expect(text()).toBe(shown);
	});

	it('leaves the snackbar of something else', async () => {
		offerUndoClear(answering(REFUSED), 'Cable Fly', cleared);
		showSnackbar({ text: 'Pull skipped' });
		await dropUndoClear(answering(REFUSED));
		expect(text()).toBe('Pull skipped');
	});
});
