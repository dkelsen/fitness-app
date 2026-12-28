import { After, Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { boxOf, middleOf } from '#lib/testing/measure.js';
import { swipeFullyLeft } from '#lib/testing/press.js';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { devicePrograms } from '#lib/device-store.js';
import { programSources } from '#lib/training/sources.js';
import { page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import RoutedPages from '#lib/testing/RoutedPages.svelte';
import { startCycleOf } from '#lib/testing/training-screen.js';
import ProgramsPage from './+page.svelte';
import ProgramPage from './[program]/+page.svelte';
import ArchivedPage from './archived/+page.svelte';

interface World {
	screen: RenderResult<Component, typeof AppShell>;
}

const NOT_ANSWERED = { ...programSources };

After(() => {
	vi.useRealTimers();
	Object.assign(programSources, NOT_ANSWERED);
	return Promise.resolve();
});

const PAGES: Record<string, Component> = new Proxy(
	{},
	{
		get: (_, path) => {
			if (path === '/programs') return ProgramsPage;
			if (path === '/programs/archived') return ArchivedPage;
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
	const programs = await devicePrograms();
	const created = await programs.create({ name, perWeek });
	if (!created.ok) throw new Error(`could not create ${name}: ${created.problem}`);
	for (let day = 2; day <= workoutDays; day++) {
		const added = await programs.addWorkoutDay(created.id, `Day ${day}`);
		if (!added.ok) throw new Error(`could not add Day ${day}: ${added.problem}`);
	}
	return created.id;
}

async function openMenuOf(world: World, name: string) {
	await main(world)
		.getByRole('button', { name: `More actions for ${name}` })
		.click();
	await expect.element(world.screen.getByRole('menu')).toBeVisible();
}

const menuItems = (world: World) =>
	world.screen
		.getByRole('menu')
		.getByRole('menuitem')
		.elements()
		.map((item) => item.textContent?.trim());

const ROW = /^(.*?)\s*(?:Cycle running ·\s*)?\d+ Workout Days? · \d+ per week$/;

const rowNames = (world: World) =>
	main(world)
		.getByRole('link')
		.elements()
		.map((row) => ROW.exec(row.textContent?.trim() ?? '')?.[1])
		.filter(Boolean);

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

async function saveAndTapAgain(world: World) {
	const button = newProgramDialog(world).getByRole('button', { name: 'Save', exact: true });
	const box = button.element().getBoundingClientRect();
	const root = document.documentElement.style;
	root.setProperty('--motion-exit-duration', '1500ms');
	await commands.emulateMotion('no-preference');
	try {
		await button.click();
		await vi.waitFor(() => expect(router.url.pathname).toMatch(/^\/programs\/[^/]+$/), {
			interval: 5
		});
		router.params = { program: router.url.pathname.split('/')[2] };
		await vi.waitFor(
			() => main(world).getByRole('button', { name: 'Delete', exact: true }).element(),
			{ interval: 5 }
		);
		await commands.tapAt(box.x + box.width / 2, box.y + box.height / 2);
		await expect.element(newProgramDialog(world), { timeout: 4000 }).not.toBeInTheDocument();
		await new Promise((resolve) => setTimeout(resolve, 300));
	} finally {
		root.removeProperty('--motion-exit-duration');
		await commands.emulateMotion('reduce');
	}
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
		await startCycleOf(id);
	}
);

Given(
	'the Programs {string} and the Archived {string}',
	async (_world: World, name: string, archived: string) => {
		await addProgram(name, 1, 4);
		const id = await addProgram(archived, 1, 4);
		programSources.loggedProgramIds = () => Promise.resolve(new Set([id]));
		const done = await (await devicePrograms()).archive(id);
		if (!done.ok) throw new Error(`could not archive ${archived}: ${done.problem}`);
	}
);

Given(
	'the Programs {string} and {string} on the Programs page',
	async (world: World, ...names: string[]) => {
		for (const name of names) await addProgram(name, 1, 4);
		await openPrograms(world);
	}
);

Given('no Programs', async (world: World) => {
	await openPrograms(world);
	await vi.waitFor(() => main(world).getByText('No Programs yet').element());
});

Given('the Program {string} with nothing logged', async (world: World, name: string) => {
	await addProgram(name, 1, 4);
	await openPrograms(world);
});

Given('the {string} dialog is open and empty', async (world: World, title: string) => {
	expect(title).toBe('New Program');
	await openPrograms(world);
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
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
		await expect.element(nameField(world)).toHaveFocus();
		await nameField(world).fill(name);
		await setPerWeek(world, perWeek);
		await saveAndTapAgain(world);
	}
);

When('the Owner swipes {string}', async (world: World, name: string) => {
	const row = main(world).getByRole('link', { name: new RegExp(`^${name}`) });
	await vi.waitFor(() => {
		row.element();
		main(world)
			.getByRole('button', { name: `More actions for ${name}` })
			.element();
	});
	await swipeFullyLeft(row);
});

When('the Owner taps Duplicate in the menu of {string}', async (world: World, name: string) => {
	await openMenuOf(world, name);
	await world.screen.getByRole('menu').getByRole('menuitem', { name: 'Duplicate' }).click();
});

const OPENING_MS = 1000;

async function typePerWeekWhileDialogOpens(world: World, perWeek: number) {
	const field = perWeekField(world).element() as HTMLInputElement;
	field.focus();
	vi.advanceTimersByTime(OPENING_MS);
	vi.useRealTimers();
	await userEvent.keyboard(String(perWeek));
}

When('the Owner sets {int} per week and taps Save', async (world: World, perWeek: number) => {
	await typePerWeekWhileDialogOpens(world, perWeek);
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

Then(
	'the page shows {string} and the link {string}',
	async (world: World, count: string, link: string) => {
		await expect.element(main(world).getByText(count, { exact: true })).toBeVisible();
		const [label, number] = link.split(' ');
		await expect
			.element(main(world).getByRole('link', { name: new RegExp(`^${label}\\s*${number}$`) }))
			.toBeVisible();
	}
);

Then(
	'the Archived page lists {string}, whose menu offers Duplicate and Restore',
	async (world: World, name: string) => {
		await main(world)
			.getByRole('link', { name: /^Archived/ })
			.click();
		await expect
			.element(main(world).getByRole('heading', { level: 1, name: 'Archived', exact: true }))
			.toBeVisible();
		await expect.poll(() => rowNames(world)).toEqual([name]);
		await openMenuOf(world, name);
		await expect.poll(() => menuItems(world)).toEqual(['Duplicate', 'Restore']);
	}
);

Then(/^the rows read, in this order: (.+)$/, async (world: World, list: string) => {
	const names = [...list.matchAll(/"([^"]*)"/g)].map(([, name]) => name);
	await expect.poll(() => rowNames(world)).toEqual(names);
});

Then(
	'the row of {string} is at least 88 pixels tall, with ⋮ centred on it',
	async (world: World, name: string) => {
		const link = main(world).getByRole('link', { name: new RegExp(`^${name}`) });
		await expect.element(link).toBeVisible();
		const row = boxOf(link.element());
		expect(row.height).toBeGreaterThanOrEqual(88);
		const more = main(world).getByRole('button', { name: `More actions for ${name}`, exact: true });
		expect(Math.abs(middleOf(boxOf(more.element())) - middleOf(row))).toBeLessThanOrEqual(1);
	}
);
