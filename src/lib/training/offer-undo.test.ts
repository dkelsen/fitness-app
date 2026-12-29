import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { beforeEach, expect, it } from 'vitest';
import { closeProblem, currentProblem } from '#lib/problem/problem.svelte.js';
import {
	closeSnackbar,
	closeSpentSnackbar,
	currentSnackbar,
	runSnackbarAction,
	showSnackbar
} from '#lib/snackbar/snackbar.svelte.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import type { LoggingWorld } from '#lib/testing/logging-world.js';
import { idOfProgram } from '#lib/testing/program-world.js';
import {
	cycleDayPlace,
	givenRunningCycle,
	givenSkipped,
	startCycle
} from '#lib/testing/training-world.js';
import { anotherCycleRuns, offerUndo } from './offer-undo.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const PROGRAM_NAME = 'Push Pull Legs';
const text = () => currentSnackbar()?.text;

beforeEach(() => {
	closeSnackbar();
	closeProblem();
});

async function skippedLastDay() {
	const world = {} as LoggingWorld;
	await givenRunningCycle(world, PROGRAM_NAME, 1);
	const { training } = world;
	const place = await cycleDayPlace(world, 4);
	for (const day of [1, 2, 3, 4]) await givenSkipped(world, day);
	offerUndo(
		{ text: 'Day 4 skipped' },
		{ run: () => training.undoSkip(place), spent: () => anotherCycleRuns(training, place) }
	);
	return { world, training, place };
}

it('Undo of the last skip comes back after a failed save, and then works', async () => {
	const { training, place } = await skippedLastDay();
	const restore = failStorageAfterRecords(0);
	await runSnackbarAction();
	restore();
	expect(currentProblem()).toMatchObject({ headline: "Couldn't undo" });
	expect(text()).toBe('Day 4 skipped');

	await runSnackbarAction();
	expect(text()).toBeUndefined();
	expect(await training.cycleDay(place).read()).toMatchObject({ state: 'next' });
});

it('Undo of a skip stays while its Cycle is the newest, and goes when another one starts', async () => {
	const { world } = await skippedLastDay();
	await closeSpentSnackbar();
	expect(text()).toBe('Day 4 skipped');

	await startCycle(world, PROGRAM_NAME, 4);
	await closeSpentSnackbar();
	expect(text()).toBeUndefined();
});

it('Undo of a skip does not come back when another Cycle started', async () => {
	const { world } = await skippedLastDay();
	await startCycle(world, PROGRAM_NAME, 4);
	await runSnackbarAction();
	expect(currentProblem()).toMatchObject({ headline: "Couldn't undo" });
	expect(text()).toBeUndefined();
});

it('Undo of a skip does not come back when the Program was removed', async () => {
	const { world } = await skippedLastDay();
	const removed = await world.programs.remove(await idOfProgram(world, PROGRAM_NAME));
	expect(removed).toEqual({ ok: true });
	await runSnackbarAction();
	expect(currentProblem()).toMatchObject({
		headline: "Couldn't undo",
		text: 'This Cycle is not running any more.'
	});
	expect(text()).toBeUndefined();
});

it('Undo of a skip stays while its Cycle runs, also when the Device could not check it', async () => {
	const world = {} as LoggingWorld;
	await givenRunningCycle(world, PROGRAM_NAME);
	const { training } = world;
	const place = await cycleDayPlace(world, 1);
	expect(await anotherCycleRuns(training, place)).toBe(false);

	const unread = {
		home: { ...training.home, read: () => Promise.reject(new Error('no storage')) }
	};
	expect(await anotherCycleRuns(unread, place)).toBe(false);
});

it('an Undo of something else stays', async () => {
	showSnackbar({ text: 'Squat deleted', action: { label: 'Undo', run: () => {} } });
	await closeSpentSnackbar();
	expect(text()).toBe('Squat deleted');
});
