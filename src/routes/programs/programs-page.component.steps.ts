import { After, Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { commands } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { devicePrograms, deviceStore } from '#lib/device-store.js';
import { WORKOUT_DAY } from '#lib/programs/programs.js';
import { programSources } from '#lib/programs/sources.js';
import { page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import RoutedPages from '#lib/testing/RoutedPages.svelte';
import ProgramsPage from './+page.svelte';
import ProgramPage from './[program]/+page.svelte';

interface World {
	screen: RenderResult<Component, typeof AppShell>;
}

const NOT_ANSWERED = { ...programSources };

After(() => {
	Object.assign(programSources, NOT_ANSWERED);
	return Promise.resolve();
});

const PAGES: Record<string, Component> = new Proxy(
	{},
	{
		get: (_, path) => {
			if (path === '/programs') return ProgramsPage;
			if (typeof path === 'string' && path.startsWith('/programs/')) return ProgramPage;
			return undefined;
		}
	}
);

const main = (world: World) => world.screen.getByRole('main');
const newProgramDialog = (world: World) =>
	world.screen.getByRole('dialog', { name: 'New Program', exact: true });
const nameField = (world: World) =>
	newProgramDialog(world).getByRole('textbox', { name: 'Name', exact: false });
const perWeekField = (world: World) =>
	newProgramDialog(world).getByRole('textbox', { name: 'Workout Days per week' });

async function addProgram(name: string, workoutDays: number, perWeek: number) {
	const created = await (await devicePrograms()).create({ name, perWeek });
	if (!created.ok) throw new Error(`could not create ${name}: ${created.problem}`);
	const store = await deviceStore();
	for (let day = 2; day <= workoutDays; day++) {
		await store.write(WORKOUT_DAY.name, crypto.randomUUID(), {
			programId: created.id,
			name: `Day ${day}`,
			sortKey: `x${day}`
		});
	}
	return created.id;
}

async function openPrograms(world: World) {
	await resetRouter('/programs');
	world.screen = await render(RoutedPages, { pages: PAGES }, { wrapper: AppShell });
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'Programs' }))
		.toBeVisible();
}

async function openNewProgram(world: World) {
	await world.screen.getByRole('button', { name: 'New Program', exact: true }).click();
	await expect.element(newProgramDialog(world)).toBeVisible();
}

async function setPerWeek(world: World, perWeek: number) {
	await perWeekField(world).fill(String(perWeek));
}

async function save(world: World) {
	await newProgramDialog(world).getByRole('button', { name: 'Save', exact: true }).click();
}

Given(
	/^the Programs "([^"]*)" \((\d+) Workout Days, (\d+) per week\) and "([^"]*)" \((\d+) Workout Days, (\d+) per week\)$/,
	async (_world: World, ...cells: string[]) => {
		await addProgram(cells[0], Number(cells[1]), Number(cells[2]));
		await addProgram(cells[3], Number(cells[4]), Number(cells[5]));
	}
);

Given(
	/^the Program "([^"]*)" \((\d+) Workout Days, (\d+) per week\) with a Cycle running$/,
	async (_world: World, name: string, workoutDays: string, perWeek: string) => {
		const id = await addProgram(name, Number(workoutDays), Number(perWeek));
		programSources.isCycleRunning = (program) => program === id;
	}
);

Given('no Programs', async (world: World) => {
	await openPrograms(world);
	await expect.element(main(world).getByText('No Programs yet')).toBeVisible();
});

Given('the Program {string} with nothing logged', async (world: World, name: string) => {
	await addProgram(name, 1, 4);
	await openPrograms(world);
});

Given('the {string} dialog is open and empty', async (world: World, title: string) => {
	expect(title).toBe('New Program');
	await openPrograms(world);
	await openNewProgram(world);
	await expect.element(nameField(world)).toHaveValue('');
});

When('the Owner opens Programs', async (world: World) => {
	await openPrograms(world);
});

When(
	'the Owner taps "New Program", types {string}, sets {int} per week and taps Save',
	async (world: World, name: string, perWeek: number) => {
		await openNewProgram(world);
		await nameField(world).fill(name);
		await setPerWeek(world, perWeek);
		await save(world);
	}
);

When('the Owner swipes {string}', async (world: World, name: string) => {
	const row = main(world).getByRole('link', { name: new RegExp(`^${name}`) });
	await expect.element(row).toBeVisible();
	await expect
		.element(main(world).getByRole('button', { name: `More actions for ${name}` }))
		.toBeVisible();
	await commands.dragBy(row.selector, -240, 0);
});

When('the Owner sets {int} per week and taps Save', async (world: World, perWeek: number) => {
	await setPerWeek(world, perWeek);
	await save(world);
});

Then('the page shows {string}', async (world: World, text: string) => {
	await expect.element(main(world).getByText(text, { exact: true })).toBeVisible();
});

Then('the rows read {string} and {string}', async (world: World, ...facts: string[]) => {
	for (const line of facts) {
		await expect.element(main(world).getByText(line, { exact: true })).toBeVisible();
	}
});

Then('the row reads {string}', async (world: World, facts: string) => {
	await expect.element(main(world).getByText(facts, { exact: true })).toBeVisible();
});

Then(
	'the Program page of {string} opens on the tab {string}',
	async (world: World, name: string, tab: string) => {
		const programs = await devicePrograms();
		await expect
			.poll(async () => (await programs.list()).map((shown) => shown.name))
			.toEqual([name]);
		const [program] = await programs.list();
		await expect.poll(() => router.url.pathname).toBe(`/programs/${program.id}`);
		router.params = { program: program.id };
		await expect
			.element(main(world).getByRole('heading', { level: 1, name, exact: true }))
			.toBeVisible();
		await expect
			.element(main(world).getByRole('tab', { name: tab, exact: true }))
			.toHaveAttribute('aria-selected', 'true');
	}
);

Then('the snackbar shows {string} with Undo', async (world: World, text: string) => {
	const snackbar = world.screen.getByRole('status').filter({ hasText: text });
	await expect.element(snackbar).toBeVisible();
	await expect.element(snackbar.getByRole('button', { name: 'Undo' })).toBeVisible();
});

Then(
	'the name shows {string} and per week shows {string}',
	async (world: World, nameError: string, perWeekError: string) => {
		await expect.element(nameField(world)).toHaveAccessibleDescription(nameError);
		await expect.element(perWeekField(world)).toHaveAccessibleDescription(perWeekError);
	}
);

Then('the dialog stays open', async (world: World) => {
	await expect.element(newProgramDialog(world)).toBeVisible();
});
