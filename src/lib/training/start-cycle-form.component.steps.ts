import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import {
	givenProgramOnDevice,
	givenTrainableProgram,
	openPage,
	startCycleOf,
	startForm,
	weeksField,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';
import { quoted } from '#lib/testing/quoted.js';

const cards = (world: World) =>
	world.screen
		.getByRole('list', { name: /^Cycle Days of Cycle Week/ })
		.getByRole('listitem')
		.elements()
		.map((card) => card.querySelector('a')?.textContent?.replace(/\s+/g, ' ').trim());

const weekButton = (world: World, week: number) =>
	world.screen.getByRole('button', { name: `Cycle Week ${week}`, exact: true });

const openMenu = (world: World, name: string) =>
	world.screen.getByRole('button', { name: `More actions for ${name}`, exact: true }).click();

Given(
	'the Programs {string} and {string}, and no Cycle',
	async (world: World, ...names: string[]) => {
		for (const name of names) await givenTrainableProgram(name);
		await openPage(world, '/programs');
	}
);

Given('Home with a running Cycle of {string}', async (world: World, name: string) => {
	const id = await givenProgramOnDevice(name);
	await startCycleOf(id);
	await openPage(world, '/');
});

Given(
	'the Owner is starting a Cycle, with no Program picked and no Cycle Weeks',
	async (world: World) => {
		await givenTrainableProgram('Push Pull Legs');
		await openPage(world, '/');
		await world.screen.getByRole('button', { name: 'Start a Cycle', exact: true }).click();
		await weeksField().fill('');
	}
);

When(
	'the Owner starts a Cycle of {string} with {int} Cycle Weeks',
	async (world: World, name: string, weeks: number) => {
		await openMenu(world, name);
		await page.getByRole('menuitem', { name: 'Start a Cycle', exact: true }).click();
		await weeksField().fill(String(weeks));
		await startForm().getByRole('button', { name: 'Start', exact: true }).click();
	}
);

When('the Owner chooses Cycle Week {int}', async (world: World, week: number) => {
	await weekButton(world, week).click();
});

Then(
	'Home shows the Cycle of {string} with {int} Cycle Weeks and Cycle Week {int} chosen',
	async (world: World, name: string, weeks: number, chosen: number) => {
		await expect
			.element(world.screen.getByRole('heading', { level: 1, name: 'Home' }))
			.toBeInTheDocument();
		await expect.element(world.screen.getByText(name, { exact: true })).toBeVisible();
		await expect.element(weekButton(world, chosen)).toHaveAttribute('aria-pressed', 'true');
		await expect.element(weekButton(world, weeks)).toBeInTheDocument();
		expect(weekButton(world, weeks + 1).elements()).toHaveLength(0);
	}
);

Then(/^the Cycle Days read (.+)$/, async (world: World, list: string) => {
	const expected = quoted(list);
	await expect.poll(() => cards(world)).toEqual(expected);
});

Then(
	'the app refuses the new Cycle with {string} and {string}',
	async (_world: World, program: string, weeks: string) => {
		await expect.element(startForm().getByRole('radiogroup')).toHaveAccessibleDescription(program);
		await expect.element(weeksField()).toHaveAccessibleDescription(weeks);
	}
);

Then('the first Program has the focus', async () => {
	await expect.element(startForm().getByRole('radio').first()).toHaveFocus();
});
