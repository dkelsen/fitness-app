import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { deviceExercises } from '#lib/device-store.js';
import { draftOf } from '#lib/exercises/exercises.js';
import { page as router } from '#lib/testing/fake-router.svelte.js';
import { exerciseId } from '#lib/testing/program-screen.js';
import {
	givenDayPlanned,
	openLoggingPage,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

type NoteScreen = World & { exerciseId: string };

const PLAN = { sets: 3, from: 6, to: 8 };

async function exerciseOf(world: NoteScreen) {
	const exercise = await (await deviceExercises()).find(world.exerciseId);
	if (!exercise) throw new Error('the Exercise is not on this Device');
	return exercise;
}

async function openCard(world: NoteScreen) {
	const { name } = await exerciseOf(world);
	await givenDayPlanned('Push', [{ exercise: name, plan: PLAN }]);
	await openLoggingPage(world);
	await expect.element(cardOf(world)).toBeVisible();
}

const cardOf = (world: NoteScreen) =>
	world.screen
		.getByRole('main')
		.getByRole('list', { name: 'Exercises', exact: true })
		.getByRole('listitem');

const noteLine = (world: NoteScreen) =>
	cardOf(world).getByRole('button', { name: /Exercise Note/ });

const layer = () => browser.getByRole('dialog', { name: /Exercise Note/ });

async function changeNote(world: NoteScreen, note: string) {
	await openCard(world);
	await noteLine(world).click();
	await layer().getByRole('button', { name: 'Edit', exact: true }).click();
	await layer().getByRole('textbox').fill(note);
	await layer().getByRole('button', { name: 'Save', exact: true }).click();
}

Given(
	'{string} at {int}–{int} reps with the Exercise Note {string}',
	async (world: NoteScreen, name: string, from: number, to: number, note: string) => {
		if (from !== PLAN.from || to !== PLAN.to) throw new Error('the card plans 6–8 reps');
		world.exerciseId = await exerciseId(name);
		const edit = { ...draftOf(await exerciseOf(world)), note };
		const saved = await (await deviceExercises()).edit(world.exerciseId, edit);
		if (!saved.ok) throw new Error(`could not save the Exercise Note: ${saved.problem}`);
	}
);

When(
	'the Owner opens the Exercise Note on its card, taps Edit, types {string} and taps Save',
	changeNote
);

When('the Owner clears its Exercise Note and taps Save', async (world: NoteScreen) => {
	await changeNote(world, '');
});

Then(
	'the logging page shows again, and the Exercise Note is {string}',
	async (world: NoteScreen, note: string) => {
		await expect.element(layer()).not.toBeInTheDocument();
		expect(router.url.pathname).toBe('/logging');
		const shownNote = () => noteLine(world).element().textContent.trim().split(' · ').at(-1);
		await expect.poll(shownNote).toBe(note);
		expect((await exerciseOf(world)).note).toBe(note);
	}
);

Then(
	'its card reads {string}, and its menu offers {string}',
	async (world: NoteScreen, line: string, item: string) => {
		const card = cardOf(world);
		await expect.element(layer()).not.toBeInTheDocument();
		await expect.element(card.getByText(line, { exact: true })).toBeVisible();
		await card.getByRole('button', { name: /^More actions/ }).click();
		await expect
			.element(world.screen.getByRole('menuitem', { name: item, exact: true }))
			.toBeVisible();
	}
);
