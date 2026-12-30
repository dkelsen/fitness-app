import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	addExercise,
	addExerciseWithNote,
	changeNote,
	editDialog,
	openExercisePage,
	valueOf,
	type ExerciseNoteWorld as World
} from '../testing/exercise-note-screen.js';

Given('{string} with the Exercise Note {string}', addExerciseWithNote);

Given('{string} with no secondary Muscles and no Exercise Note', addExercise);

Given(
	'the Owner changed only the Exercise Note of {string} to {string}',
	async (world: World, name: string, note: string) => {
		await addExerciseWithNote(world, name, 'Seat 4');
		await changeNote(world, note);
	}
);

When(
	'the Owner changes its Exercise Note to {string} and saves',
	async (world: World, note: string) => {
		await changeNote(world, note);
		await editDialog(world).getByRole('button', { name: 'Save', exact: true }).click();
	}
);

When('the Owner opens its Exercise page', openExercisePage);

Then('the Exercise Note reads {string}', async (world: World, note: string) => {
	await expect.element(editDialog(world)).not.toBeInTheDocument();
	await expect.poll(() => valueOf(world, 'Exercise Note')?.textContent?.trim()).toBe(note);
});

Then(
	'its secondary Muscles and Exercise Note both read {string}',
	(world: World, value: string) => {
		for (const label of ['Secondary Muscles', 'Exercise Note']) {
			expect(valueOf(world, label)?.textContent?.trim(), label).toBe(value);
		}
	}
);

Then(
	'keeping on editing still shows the Exercise Note {string}',
	async (world: World, note: string) => {
		const question = world.screen.getByRole('alertdialog');
		await question.getByRole('button', { name: 'Keep editing', exact: true }).click();
		await expect.element(question).not.toBeInTheDocument();
		const field = world.screen
			.getByRole('dialog')
			.getByRole('textbox', { name: /^(Exercise )?Note$/ });
		await expect.element(field).toHaveValue(note);
	}
);

Then('the dialog asks {string}', async (world: World, question: string) => {
	await expect.element(world.screen.getByRole('alertdialog', { name: question })).toBeVisible();
});

Then('{string} shows {string} again', async (world: World, label: string, value: string) => {
	const question = world.screen.getByRole('alertdialog');
	await question.getByRole('button', { name: label, exact: true }).click();
	await expect.element(question).not.toBeInTheDocument();
	const note = world.screen
		.getByRole('dialog')
		.getByRole('textbox', { name: /^(Exercise )?Note$/ });
	await expect.element(note).toHaveValue(value);
});
