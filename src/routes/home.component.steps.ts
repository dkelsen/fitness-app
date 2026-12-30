import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from '#lib/testing/fake-router.svelte.js';
import { devicePrograms, deviceTraining } from '#lib/device-store.js';
import { back } from '#lib/navigation/browser-history.js';
import {
	emptyProgram,
	finishCycleOf,
	finishDay,
	givenProgramOnDevice,
	givenTrainableProgram,
	logSets,
	openPage,
	placeOf,
	programChoice,
	skipUntil,
	startCycleOf,
	weeksField,
	type TrainingScreen
} from '#lib/testing/training-screen.js';

type World = TrainingScreen & { startedDay: string };

const ABOVE_SHARED_STEP = 1;

const main = (world: World) => world.screen.getByRole('main');
const button = (world: World, name: string) =>
	main(world).getByRole('button', { name, exact: true });

Given('the Program {string} and no Cycle', async (_world: World, name: string) => {
	await givenTrainableProgram(name);
});

Given('no Program that can start a Cycle', async () => {
	await givenProgramOnDevice('Push Pull Legs');
});

Given(
	'no Program that can start a Cycle, and the Owner is making a new Program from Home',
	async (world: World) => {
		const name = 'New Program';
		await givenProgramOnDevice('Push Pull Legs');
		await openPage(world, '/');
		await button(world, name).click();
		await expect.element(world.screen.getByRole('dialog', { name, exact: true })).toBeVisible();
	}
);

Given('a finished Cycle of {string}', async (_world: World, name: string) => {
	await finishCycleOf(await givenTrainableProgram(name));
});

Given(
	'a finished Cycle of {string}, which is the only Program and now has no Exercises',
	async (_world: World, name: string) => {
		const programId = await givenTrainableProgram(name);
		await finishCycleOf(programId);
		await emptyProgram(programId);
	}
);

const cardOf = (world: World, name: string) =>
	main(world).getByRole('listitem').filter({ hasText: 'Next' }).filter({ hasText: name });

const heading = (world: World, name: string) =>
	main(world).getByRole('heading', { level: 1, name, exact: true });

Given('a running Cycle with {string} next', async (_world: World, name: string) => {
	const days = [name, ...['Push', 'Pull', 'Legs'].filter((day) => day !== name)];
	await startCycleOf(await givenProgramOnDevice('Push Pull Legs', days));
});

Given(
	'a running Cycle of {string} in Cycle Week {int}, with Cycle Day {int} done, Cycle Day {int} next and Cycle Day {int} skipped',
	async (
		_world: World,
		name: string,
		week: number,
		done: number,
		next: number,
		skipped: number
	) => {
		const programId = await givenTrainableProgram(name);
		await startCycleOf(programId);
		await skipUntil(week, done);
		const training = await deviceTraining();
		const place = await placeOf(week, done);
		const shown = await training.cycleDay(place).read();
		const programs = await devicePrograms();
		const days = await programs.workoutDays(programId);
		const [planned] = await programs.prescriptions(
			days.find((day) => day.name === shown?.name)!.id
		);
		await logSets(planned, ['20 × 12'], place);
		await finishDay(place);
		const skip = await training.skipCycleDay(await placeOf(week, skipped));
		if (!skip.ok) throw new Error(`could not skip Cycle Day ${skipped}: ${skip.problem}`);
		const { cycle } = await training.home.read();
		const open = cycle?.weeks[week - 1].find((day) => day.state === 'next');
		if (open?.day !== next) throw new Error(`Cycle Day ${open?.day} is next, not ${next}`);
	}
);

When('the Owner starts {string} from Home', async (world: World, name: string) => {
	await openPage(world, '/');
	await cardOf(world, name).getByRole('link', { name: 'Start', exact: true }).click();
	world.startedDay = name;
});

When('the Owner goes to start a new Cycle from Home', async (world: World) => {
	await openPage(world, '/');
	await button(world, 'Start a Cycle').click();
});

When('the Owner opens Home', async (world: World) => {
	await openPage(world, '/');
});

function cardTexts(world: World) {
	const list = world.screen.getByRole('list', { name: /^Cycle Days of Cycle Week/ });
	return [...(list.query()?.children ?? [])].map((card) => {
		const link = card.querySelector('a')!;
		const [place, name] = [...link.children[0].children].map((line) => line.textContent);
		const texts = [place, name, link.children[1].textContent]
			.map((text) => text?.replace(/\s+/g, ' ').trim())
			.filter(Boolean);
		const buttons = [...card.querySelectorAll('a')].slice(1).map((one) => one.textContent);
		return [`"${texts.join(' · ')}"`, ...buttons.map((label) => `with ${label}`)].join(' ');
	});
}

Then(
	'Home shows {string} and Cycle Week {int} is chosen',
	async (world: World, program: string, week: number) => {
		await expect.element(main(world).getByText(program, { exact: true })).toBeVisible();
		await expect
			.element(button(world, `Cycle Week ${week}`))
			.toHaveAttribute('aria-pressed', 'true');
	}
);

Then(
	/^the Cycle Days read (".+" with Start.*)$/,
	async (world: World, list: string) => {
		const expected = list.match(/"[^"]*"(?: with Start)?/g);
		await expect.poll(() => cardTexts(world)).toEqual(expected);
	},
	ABOVE_SHARED_STEP
);

Then(
	'Home says {string} and offers {string}',
	async (world: World, title: string, name: string) => {
		await expect.element(main(world).getByText(title, { exact: true })).toBeVisible();
		await expect.element(button(world, name)).toBeVisible();
	}
);

Then(
	'{string} and {int} Cycle Weeks are already picked for the new Cycle',
	async (_world: World, name: string, weeks: number) => {
		await expect.element(programChoice(name)).toBeChecked();
		await expect.element(weeksField()).toHaveValue(String(weeks));
	}
);

Then('Home shows', async (world: World) => {
	await expect.element(world.screen.getByRole('dialog')).not.toBeInTheDocument();
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'Home', exact: true }))
		.toBeInTheDocument();
	await expect.element(button(world, 'New Program')).toBeVisible();
});

Then('the logging page of {string} opens', async (world: World, name: string) => {
	await expect.poll(() => page.url.pathname).toBe('/logging');
	await expect.element(heading(world, name)).toBeVisible();
});

Then('after Back, the Owner can open that Cycle Day without starting it', async (world: World) => {
	await back();
	const card = cardOf(world, world.startedDay);
	await card.getByText(world.startedDay, { exact: true }).click();
	await expect.element(heading(world, world.startedDay)).toBeVisible();
	expect(page.url.pathname).toBe('/cycle-day');
});
