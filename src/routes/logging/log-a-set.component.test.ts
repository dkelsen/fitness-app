import { expect, it } from 'vitest';
import {
	expectProblemAtReps,
	expectSetLogged,
	logButton,
	logInSheet,
	openSetWithNoReps,
	openWithLastTime,
	openWithSetLogged,
	sheet,
	sheetPlaces,
	typeOverSet
} from '#lib/testing/logging-screen.js';
import { boxOf, colorOf, colorOfToken } from '#lib/testing/measure.js';
import { setBox, type TrainingScreen } from '#lib/testing/training-screen.js';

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

it('The sheet of a logged Set shows only Log, across its full width', async () => {
	const world = {} as TrainingScreen;
	await openWithSetLogged(world, 'Barbell Bench Press', '80 × 7');

	await setBox(world, 1).click();

	await expect.element(logButton(world)).toBeVisible();
	await expect
		.element(sheet(world).getByRole('button', { name: 'Clear', exact: true }))
		.not.toBeInTheDocument();
	const reps = sheet(world).getByRole('textbox', { name: 'Reps', exact: true }).element();
	const weight = sheet(world).getByRole('textbox', { name: 'Weight', exact: true }).element();
	const log = boxOf(logButton(world).element());
	expect(log.left).toBeCloseTo(boxOf(weight).left, 0);
	expect(log.right).toBeCloseTo(boxOf(reps).right, 0);
});
