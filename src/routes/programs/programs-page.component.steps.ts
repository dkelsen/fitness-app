import { After, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { swipeFullyLeft } from '#lib/testing/press.js';
import { devicePrograms } from '#lib/device-store.js';
import { page as router } from '#lib/testing/fake-router.svelte.js';
import {
	addProgram,
	main,
	openPrograms,
	type ProgramsWorld as World
} from '#lib/testing/programs-page-screen.js';
import { archiveTrained, startCycleOf } from '#lib/testing/training-screen.js';
import { quoted } from '#lib/testing/quoted.js';

After(() => {
	vi.useRealTimers();
	return Promise.resolve();
});

const newProgramDialog = (world: World) =>
	world.screen.getByRole('dialog', { name: 'New Program', exact: true });
const nameField = (world: World) =>
	newProgramDialog(world).getByRole('textbox', { name: 'Name', exact: false });
const perWeekField = (world: World) =>
	newProgramDialog(world).getByRole('textbox', { name: 'Workout Days per week' });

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
		await archiveTrained(id);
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

Given('the Owner is creating a Program and has entered nothing', async (world: World) => {
	await openPrograms(world);
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	await openNewProgram(world);
	await expect.element(nameField(world)).toHaveValue('');
});

When('the Owner opens Programs', async (world: World) => {
	await openPrograms(world);
});

When(
	'the Owner creates the Program {string}, {int} a week',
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

When('the Owner duplicates {string}', async (world: World, name: string) => {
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

When('the Owner asks for {int} a week and saves', async (world: World, perWeek: number) => {
	await typePerWeekWhileDialogOpens(world, perWeek);
	await save(world);
});

Then('the list of Programs says {string}', async (world: World, text: string) => {
	await expect.element(main(world).getByText(text, { exact: true })).toBeVisible();
});

Then('the Programs say {string} and {string}', async (world: World, ...facts: string[]) => {
	for (const line of facts) {
		await expect.element(main(world).getByText(line, { exact: true })).toBeVisible();
	}
});

Then(
	'{string} opens on the Workout Day {string}',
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

Then(
	'the name is refused with {string} and the days a week with {string}',
	async (world: World, nameError: string, perWeekError: string) => {
		await expect.element(nameField(world)).toHaveAccessibleDescription(nameError);
		await expect.element(perWeekField(world)).toHaveAccessibleDescription(perWeekError);
	}
);

Then('the Owner is still creating the Program', async (world: World) => {
	await expect.element(newProgramDialog(world)).toBeVisible();
});

Then(
	'the list of Programs says {string}, with {string} apart',
	async (world: World, count: string, link: string) => {
		await expect.element(main(world).getByText(count, { exact: true })).toBeVisible();
		const [label, number] = link.split(' ');
		await expect
			.element(main(world).getByRole('link', { name: new RegExp(`^${label}\\s*${number}$`) }))
			.toBeVisible();
	}
);

Then(
	'the Archived Programs are {string}, which can be duplicated or restored',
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

Then(/^the Programs come in this order: (.+)$/, async (world: World, list: string) => {
	const names = quoted(list);
	await expect.poll(() => rowNames(world)).toEqual(names);
});

Then('the Owner is told {string} and can undo it', async (world: World, text: string) => {
	const snackbar = world.screen.getByRole('status').filter({ hasText: text });
	await expect.element(snackbar).toBeVisible();
	await expect.element(snackbar.getByRole('button', { name: 'Undo' })).toBeVisible();
});
