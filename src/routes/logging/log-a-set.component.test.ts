import { expect, it } from 'vitest';
import {
	expectProblemAtReps,
	expectSetLogged,
	logButton,
	logInSheet,
	openSetWithNoReps,
	openWithLastTime,
	openWithSetLogged,
	sheetPlaces,
	typeOverSet
} from '#lib/testing/logging-screen.js';
import { colorOf, colorOfToken } from '#lib/testing/measure.js';
import type { TrainingScreen } from '#lib/testing/training-screen.js';

it('Logging', async () => {
	const world = {} as TrainingScreen;
	await openWithLastTime(world, 'Barbell Bench Press', '80 × 8');

	await logInSheet(world, 1, 'Reps', '7');

	const box = await expectSetLogged(world, 1, '80 × 7');
	await expect.poll(() => colorOf(box.element())).toBe(colorOfToken('--ink'));
});

it("An error shows on Log, and the sheet doesn't move", async () => {
	const world = {} as TrainingScreen;
	await openSetWithNoReps(world, 1, 'Barbell Bench Press');
	const before = sheetPlaces(world);

	await logButton(world).click();

	await expectProblemAtReps(world, 'Enter the reps.');
	expect(sheetPlaces(world)).toEqual(before);
});

it('Typing replaces the old numbers', async () => {
	const world = {} as TrainingScreen;
	await openWithSetLogged(world, 'Barbell Bench Press', '80 × 7');

	await typeOverSet(world, 1, '8', '82.5');

	const box = await expectSetLogged(world, 1, '82.5 × 8');
	await expect.poll(() => colorOf(box.element())).toBe(colorOfToken('--ink'));
});
