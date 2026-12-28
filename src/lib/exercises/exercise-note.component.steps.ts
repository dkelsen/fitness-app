import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { deviceExercises } from '#lib/device-store.js';
import { addToDevice, aliasOf, type AliasWorld } from '../testing/exercise-screens.js';
import { page as router } from '../testing/fake-router.svelte.js';
import { colorOf } from '../testing/measure.js';
import AppShell from '../components/AppShell.svelte';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';

interface World extends AliasWorld {
	screen: RenderResult<Component, typeof AppShell>;
	noted: string;
	name: string;
}

const main = (world: World) => world.screen.getByRole('main');
const editSheet = (world: World) => world.screen.getByRole('dialog', { name: 'Edit Exercise' });
const noteField = (world: World) =>
	editSheet(world).getByRole('textbox', { name: 'Exercise Note' });

async function addExercise(world: World, name: string) {
	world.name = name;
	world.suffix = crypto.randomUUID().slice(0, 8);
	world.noted = await addToDevice(aliasOf(world, name), 'chest');
}

async function openPage(world: World) {
	router.params = { id: world.noted };
	world.screen = await render(ExercisePage, {}, { wrapper: AppShell });
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: aliasOf(world, world.name) }))
		.toBeVisible();
}

async function openPageWithNote(world: World, name: string, note: string) {
	await addExercise(world, name);
	expect(await (await deviceExercises()).saveNote(world.noted, note)).toEqual({ ok: true });
	await openPage(world);
}

async function changeNote(world: World, note: string) {
	await main(world).getByRole('button', { name: 'Edit', exact: true }).click();
	await noteField(world).fill(note);
}

function valueUnder(world: World, label: string) {
	const term = main(world).getByText(label, { exact: true }).element();
	return term.nextElementSibling!;
}

Given('{string} with the Exercise Note {string}', openPageWithNote);

Given(
	'{string} with no secondary Muscles and no Exercise Note',
	async (world: World, name: string) => {
		await addExercise(world, name);
	}
);

Given(
	'Edit Exercise for {string} with only the Exercise Note changed to {string}',
	async (world: World, name: string, note: string) => {
		await openPageWithNote(world, name, 'Seat 4');
		await changeNote(world, note);
	}
);

When(
	'the Owner opens Edit Exercise, changes the Exercise Note to {string} and taps Save',
	async (world: World, note: string) => {
		await changeNote(world, note);
		await editSheet(world).getByRole('button', { name: 'Save', exact: true }).click();
	}
);

When('the Owner opens its Exercise page', openPage);

Then(
	'the Exercise page shows {string} with {string}',
	async (world: World, label: string, value: string) => {
		await expect.element(editSheet(world)).not.toBeInTheDocument();
		await expect.element(main(world).getByText(value, { exact: true })).toBeVisible();
		expect(valueUnder(world, label).textContent?.trim()).toBe(value);
	}
);

Then(
	'both read {string}, in the same colour as the other values',
	async (world: World, none: string) => {
		await expect.element(main(world).getByText('Exercise Note', { exact: true })).toBeVisible();
		const other = colorOf(valueUnder(world, 'Primary Muscle'));
		for (const label of ['Secondary Muscles', 'Exercise Note']) {
			const value = valueUnder(world, label);
			expect(value.textContent?.trim(), label).toBe(none);
			expect(colorOf(value), label).toEqual(other);
		}
	}
);

Then('the dialog asks {string}', async (world: World, headline: string) => {
	await expect.element(world.screen.getByRole('alertdialog', { name: headline })).toBeVisible();
});

Then('{string} shows {string} again', async (world: World, button: string, note: string) => {
	const dialog = world.screen.getByRole('alertdialog');
	await dialog.getByRole('button', { name: button, exact: true }).click();
	await expect.element(dialog).not.toBeInTheDocument();
	await expect.element(noteField(world)).toHaveValue(note);
});
