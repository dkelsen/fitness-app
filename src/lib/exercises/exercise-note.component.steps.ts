import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { deviceExercises } from '#lib/device-store.js';
import { goto, page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import { addToDevice, aliasOf, type AliasWorld } from '#lib/testing/exercise-screens.js';
import { colorOf } from '#lib/testing/measure.js';
import AppShell from '../components/AppShell.svelte';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import { draftOf } from './exercises.js';

interface World extends AliasWorld {
	screen: RenderResult<Component, typeof AppShell>;
	exerciseId: string;
}

const editDialog = (world: World) => world.screen.getByRole('dialog', { name: 'Edit Exercise' });
const noteField = (world: World) =>
	editDialog(world).getByRole('textbox', { name: 'Exercise Note', exact: true });

async function addExercise(world: World, name: string) {
	world.suffix = crypto.randomUUID().slice(0, 8);
	world.exerciseId = await addToDevice(aliasOf(world, name), 'chest');
}

async function addExerciseWithNote(world: World, name: string, note: string) {
	await addExercise(world, name);
	const exercises = await deviceExercises();
	const exercise = (await exercises.find(world.exerciseId))!;
	const saved = await exercises.edit(exercise.id, { ...draftOf(exercise), note });
	expect(saved).toEqual({ ok: true });
}

async function openExercisePage(world: World) {
	await resetRouter('/exercises');
	await goto(`/exercises/${world.exerciseId}`);
	router.params = { id: world.exerciseId };
	world.screen = await render(ExercisePage, {}, { wrapper: AppShell });
	await expect.element(world.screen.getByText('Logged as', { exact: true })).toBeVisible();
}

async function changeNote(world: World, note: string) {
	await openExercisePage(world);
	await world.screen.getByRole('button', { name: 'Edit', exact: true }).click();
	await expect.element(editDialog(world)).toBeVisible();
	await noteField(world).fill(note);
}

const valueOf = (world: World, label: string) => {
	const terms = [...world.screen.getByRole('main').element().querySelectorAll('dt')];
	return terms.find((term) => term.textContent?.trim() === label)?.nextElementSibling;
};

Given('{string} with the Exercise Note {string}', addExerciseWithNote);

Given('{string} with no secondary Muscles and no Exercise Note', addExercise);

Given(
	'Edit Exercise for {string} with only the Exercise Note changed to {string}',
	async (world: World, name: string, note: string) => {
		await addExerciseWithNote(world, name, 'Seat 4');
		await changeNote(world, note);
	}
);

When(
	'the Owner opens Edit Exercise, changes the Exercise Note to {string} and taps Save',
	async (world: World, note: string) => {
		await changeNote(world, note);
		await editDialog(world).getByRole('button', { name: 'Save', exact: true }).click();
	}
);

When('the Owner opens its Exercise page', openExercisePage);

Then(
	'the Exercise page shows {string} with {string}',
	async (world: World, label: string, value: string) => {
		await expect.element(editDialog(world)).not.toBeInTheDocument();
		await expect.poll(() => valueOf(world, label)?.textContent?.trim()).toBe(value);
	}
);

Then(
	'both read {string}, in the same colour as the other values',
	(world: World, value: string) => {
		const others = ['Logged as', 'Primary Muscle'].map((label) => colorOf(valueOf(world, label)!));
		for (const label of ['Secondary Muscles', 'Exercise Note']) {
			const shown = valueOf(world, label);
			expect(shown?.textContent?.trim(), label).toBe(value);
			for (const other of others) expect(colorOf(shown!), label).toBe(other);
		}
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
