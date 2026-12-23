import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { deviceExercises, devicePrograms } from '#lib/device-store.js';
import { back, page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import RoutedPages from '#lib/testing/RoutedPages.svelte';
import ProgramPage from '../../routes/programs/[program]/+page.svelte';

interface World {
	screen: RenderResult<Component, typeof AppShell>;
	programId: string;
	day: string;
	afterFirstBack: { groups: boolean; subtitle: string | null | undefined };
}

const main = (world: World) => world.screen.getByRole('main');
const picker = (world: World) =>
	world.screen.getByRole('dialog', { name: `Add to ${world.day}`, exact: true });
const groupButton = (world: World, group: string) =>
	picker(world).getByRole('button', { name: new RegExp(`^${group} \\d+$`) });
const checkbox = (world: World, name: string) =>
	picker(world).getByRole('checkbox', { name, exact: true });
const closeButton = (world: World) =>
	picker(world).getByRole('button', { name: 'Close', exact: true });
const stepBack = (world: World) =>
	picker(world).getByRole('button', { name: 'Back to Muscle Groups', exact: true });
const subtitle = (world: World) => picker(world).getByText(/ selected$/);

async function exerciseId(name: string) {
	const exercises = await deviceExercises();
	const found = (await exercises.list()).find((exercise) => exercise.name === name);
	if (found) return found.id;
	const added = await exercises.add({
		name,
		primaryMuscle: 'chest',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(`could not add ${name}: ${added.problem}`);
	return added.id;
}

async function givenDayHolding(world: World, day: string, names: string[]) {
	const programs = await devicePrograms();
	const created = await programs.create({ name: `Program of ${day}`, perWeek: 4 });
	if (!created.ok) throw new Error(`could not create a Program: ${created.problem}`);
	world.programId = created.id;
	world.day = day;
	const [first] = await programs.workoutDays(created.id);
	const renamed = await programs.renameWorkoutDay(first.id, day);
	if (!renamed.ok) throw new Error(`could not name the Workout Day ${day}: ${renamed.problem}`);
	const ids = await Promise.all(names.map(exerciseId));
	const added = await programs.addPrescriptions({ id: first.id, name: day }, ids);
	if (!added.ok) throw new Error(`could not add to ${day}: ${added.problem}`);
	await exerciseId('Cable Fly');
}

async function openProgram(world: World) {
	const path = `/programs/${world.programId}`;
	await resetRouter(path);
	router.params = { program: world.programId };
	world.screen = await render(
		RoutedPages,
		{ pages: { [path]: ProgramPage } },
		{ wrapper: AppShell }
	);
	await vi.waitFor(() => main(world).getByRole('tablist', { name: 'Workout Days' }).element());
}

async function openPicker(world: World) {
	await main(world).getByRole('button', { name: 'Add Exercise', exact: true }).click();
	await expect.element(picker(world)).toBeVisible();
}

async function openGroup(world: World, group: string) {
	await groupButton(world, group).click();
	await expect.element(stepBack(world)).toBeVisible();
}

function rowsOf(world: World) {
	return main(world)
		.getByRole('list', { name: `Exercises in ${world.day}`, exact: true })
		.getByRole('listitem')
		.elements()
		.map((element) => element.textContent?.trim() ?? '');
}

Given(
	'the Workout Day {string} holds {string}',
	async (world: World, day: string, name: string) => {
		await givenDayHolding(world, day, [name]);
		await openProgram(world);
	}
);

Given(
	'the picker for {string} is open at Chest with {string} ticked',
	async (world: World, day: string, name: string) => {
		await givenDayHolding(world, day, []);
		await openProgram(world);
		await openPicker(world);
		await openGroup(world, 'Chest');
		await checkbox(world, name).click();
		await expect.element(checkbox(world, name)).toBeChecked();
	}
);

Given(
	'the picker for {string} is open, showing ✕ and the title {string}',
	async (world: World, day: string, title: string) => {
		await givenDayHolding(world, day, []);
		await openProgram(world);
		await openPicker(world);
		await expect.element(closeButton(world)).toBeVisible();
		await expect
			.element(picker(world).getByRole('heading', { name: title, exact: true }))
			.toBeVisible();
	}
);

When(
	'the Owner opens {string}, opens Chest, ticks {string} and {string} and taps Save',
	async (world: World, _title: string, ...names: string[]) => {
		await openPicker(world);
		await openGroup(world, 'Chest');
		for (const name of names) await checkbox(world, name).click();
		await picker(world).getByRole('button', { name: 'Save', exact: true }).click();
		await expect.element(picker(world)).not.toBeInTheDocument();
	}
);

When('the Owner opens {string} at Chest', async (world: World) => {
	await openPicker(world);
	await openGroup(world, 'Chest');
});

When('the Owner opens Chest', async (world: World) => {
	await groupButton(world, 'Chest').click();
});

When('the Owner goes Back twice', async (world: World) => {
	await back();
	await expect.element(groupButton(world, 'Chest')).toBeVisible();
	world.afterFirstBack = {
		groups: groupButton(world, 'Chest').query() !== null,
		subtitle: subtitle(world).query()?.textContent?.trim()
	};
	await back();
});

Then(
	'{string} shows {string}, {string}, {string}',
	async (world: World, day: string, ...names: string[]) => {
		await expect.element(main(world).getByRole('tab', { name: day, exact: true })).toBeVisible();
		await expect.poll(() => rowsOf(world).length).toBe(names.length);
		const rows = rowsOf(world);
		names.forEach((name, at) => expect(rows[at]).toMatch(new RegExp(`^${name}\\b`)));
	}
);

Then(
	"{string} is ticked, can't be changed and reads {string}",
	async (world: World, name: string, support: string) => {
		const box = checkbox(world, name);
		await expect.element(box).toBeChecked();
		await expect.element(box).toBeDisabled();
		await expect.element(box).toHaveAccessibleDescription(support);
	}
);

Then(
	'the first Back shows the Muscle Groups with {string} still ticked',
	(world: World, name: string) => {
		expect(world.afterFirstBack, `${name} is still ticked`).toEqual({
			groups: true,
			subtitle: '1 selected'
		});
	}
);

Then('the second Back asks {string}', async (world: World, headline: string) => {
	await expect
		.element(world.screen.getByRole('alertdialog', { name: headline, exact: true }))
		.toBeVisible();
	await expect.element(picker(world)).toBeInTheDocument();
});

Then(
	'the top bar shows ← in place of ✕, and the title {string}',
	async (world: World, title: string) => {
		await expect.element(stepBack(world)).toBeVisible();
		await expect.element(closeButton(world)).not.toBeInTheDocument();
		await expect
			.element(picker(world).getByRole('heading', { name: title, exact: true }))
			.toBeVisible();
	}
);
