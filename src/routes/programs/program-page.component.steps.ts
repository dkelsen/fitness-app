import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { devicePrograms } from '#lib/device-store.js';
import { page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import { colorOf, colorOfToken } from '#lib/testing/measure.js';
import { exerciseId } from '#lib/testing/program-screen.js';
import { archiveTrained, startCycleOf } from '#lib/testing/training-screen.js';
import RoutedPages from '#lib/testing/RoutedPages.svelte';
import ProgramPage from './[program]/+page.svelte';
import { quoted } from '#lib/testing/quoted.js';

interface World {
	opens?: () => Promise<void>;
	screen: RenderResult<Component, typeof AppShell>;
	programId: string;
}

const main = (world: World) => world.screen.getByRole('main');
const tab = (world: World, name: string) => main(world).getByRole('tab', { name, exact: true });
const menuOf = (world: World, day: string) =>
	main(world).getByRole('button', { name: `More actions for ${day}`, exact: true });
const menuItem = (world: World, name: string) =>
	world.screen.getByRole('menuitem', { name, exact: true });
const nameDialog = (world: World) =>
	world.screen.getByRole('alertdialog', { name: 'Add Workout Day', exact: true });

async function addProgram(world: World, name: string, days: string[] = []) {
	const programs = await devicePrograms();
	const created = await programs.create({ name, perWeek: 4 });
	if (!created.ok) throw new Error(`could not create ${name}: ${created.problem}`);
	world.programId = created.id;
	if (!days.length) return;
	const [first] = await programs.workoutDays(created.id);
	const renamed = await programs.renameWorkoutDay(first.id, days[0]);
	if (!renamed.ok) throw new Error(`could not rename Day 1: ${renamed.problem}`);
	for (const day of days.slice(1)) {
		const added = await programs.addWorkoutDay(created.id, day);
		if (!added.ok) throw new Error(`could not add ${day}: ${added.problem}`);
	}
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

function tabsOf(world: World) {
	return main(world)
		.getByRole('tab')
		.elements()
		.map((element) => element.textContent?.trim() ?? '');
}

Given(
	/^the Program "([^"]*)" with the Workout Days ((?:"[^"]*"(?:, )?)+)$/,
	async (world: World, name: string, days: string) => {
		await addProgram(world, name, quoted(days));
		await openProgram(world);
	}
);

Given('the Program {string} with a Cycle running', async (world: World, name: string) => {
	await addProgram(world, name);
	await startCycleOf(world.programId);
});

Given('the Archived Program {string}', async (world: World, name: string) => {
	await addProgram(world, name);
	const id = world.programId;
	const programs = await devicePrograms();
	const [first] = await programs.workoutDays(id);
	const exercises = await Promise.all(['Barbell Bench Press', 'Dumbbell Fly'].map(exerciseId));
	const added = await programs.addPrescriptions(first, exercises);
	if (!added.ok) throw new Error(`could not add to ${first.name}: ${added.problem}`);
	const [upper, lower] = await programs.prescriptions(first.id);
	const joined = await programs.joinSuperset(upper.id, lower.id);
	if (!joined.ok) throw new Error(`could not join in ${first.name}: ${joined.problem}`);
	await archiveTrained(id);
});

When('the Owner opens it', async (world: World) => {
	await (world.opens ? world.opens() : openProgram(world));
});

When('the Owner taps "+", types {string} and taps Save', async (world: World, name: string) => {
	await main(world).getByRole('button', { name: 'Add Workout Day', exact: true }).click();
	const field = nameDialog(world).getByRole('textbox', { name: 'Workout Day name' });
	await field.fill(name);
	await nameDialog(world).getByRole('button', { name: 'Save', exact: true }).click();
	await expect.element(nameDialog(world)).not.toBeInTheDocument();
	await expect
		.element(main(world).getByRole('button', { name: 'Add Workout Day', exact: true }))
		.toHaveFocus();
});

When('the Owner opens the menu of {string}', async (world: World, name: string) => {
	if (tab(world, name).query()) await tab(world, name).click();
	await menuOf(world, name).click();
});

When('the Owner deletes {string} from its menu', async (world: World, day: string) => {
	await tab(world, day).click();
	await menuOf(world, day).click();
	await menuItem(world, 'Delete').click();
	await expect.poll(() => tabsOf(world)).not.toContain(day);
	await expect.element(main(world).getByRole('tab', { selected: true })).toHaveFocus();
});

Then(
	'the tabs read {string}, {string}, {string}, with {string} selected',
	async (world: World, first: string, second: string, third: string, selected: string) => {
		await expect.poll(() => tabsOf(world)).toEqual([first, second, third]);
		await expect.element(tab(world, selected)).toHaveAttribute('aria-selected', 'true');
	}
);

Then('a swipe sideways on the content does not change the tab', async (world: World) => {
	const selected = main(world).getByRole('tab', { selected: true });
	const before = selected.element().textContent?.trim();
	await commands.dragBy(main(world).getByRole('tabpanel').selector, -240, 0);
	await expect.element(selected).toHaveTextContent(before ?? '');
	expect(tabsOf(world)).toContain(before);
});

Then('the tabs read {string}, {string}', async (world: World, ...names: string[]) => {
	await expect.poll(() => tabsOf(world)).toEqual(names);
});

Then('it offers Rename, and shows Delete as disabled', async (world: World) => {
	await expect.element(menuItem(world, 'Rename')).not.toHaveAttribute('aria-disabled', 'true');
	await expect.element(menuItem(world, 'Delete')).toHaveAttribute('aria-disabled', 'true');
	await expect.element(menuItem(world, 'Rename')).toHaveFocus();
	await userEvent.keyboard('{ArrowDown}');
	await expect.element(menuItem(world, 'Delete')).toHaveFocus();
	await userEvent.keyboard('{Enter}');
	await expect.element(menuItem(world, 'Delete')).toBeVisible();
	await expect.poll(() => tabsOf(world)).toEqual(['Day 1']);
});

Then(
	'there is no "+" tab, the Workout Day menus offer only Rename, and Edit has no per week field',
	async (world: World) => {
		await expect
			.element(main(world).getByRole('button', { name: 'Add Workout Day' }))
			.not.toBeInTheDocument();
		for (const day of tabsOf(world)) {
			await tab(world, day).click();
			await menuOf(world, day).click();
			await expect
				.poll(() =>
					world.screen
						.getByRole('menuitem')
						.elements()
						.map((item) => item.textContent?.trim())
				)
				.toEqual(['Rename']);
			await world.screen.getByRole('button', { name: 'Close menu' }).click();
		}
		await world.screen.getByRole('button', { name: 'Edit', exact: true }).click();
		const dialog = world.screen.getByRole('dialog', { name: 'Edit Program', exact: true });
		await expect.element(dialog.getByRole('textbox', { name: 'Name', exact: false })).toBeVisible();
		await expect
			.element(dialog.getByRole('textbox', { name: 'Workout Days per week' }))
			.not.toBeInTheDocument();
	}
);

Then('the facts line starts with {string}', async (world: World, start: string) => {
	await expect.element(main(world).getByText(new RegExp(`^${start} · `))).toBeVisible();
});

Then('the subtitle reads {string}', async (world: World, subtitle: string) => {
	await expect.element(world.screen.getByText(subtitle, { exact: true })).toBeVisible();
});

Then(
	'the page offers only Restore, with no Edit, "+" tab, menus, drag handles or join buttons',
	async (world: World) => {
		await expect
			.element(world.screen.getByRole('button', { name: 'Restore', exact: true }))
			.toBeVisible();
		await expect
			.element(world.screen.getByRole('button', { name: /^Superset /, pressed: true }))
			.not.toBeInTheDocument();
		for (const name of [
			'Edit',
			'Add Workout Day',
			/^More actions/,
			/^Reorder /,
			/^Superset /,
			'Add Exercise'
		]) {
			await expect.element(world.screen.getByRole('button', { name })).not.toBeInTheDocument();
		}
		const sign = main(world).getByRole('img', {
			name: 'Superset Barbell Bench Press with Dumbbell Fly',
			exact: true
		});
		await expect.element(sign).toBeVisible();
		expect(colorOf(sign.element())).toBe(colorOfToken('--accent'));
	}
);
