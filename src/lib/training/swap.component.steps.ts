import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { devicePrograms, deviceTraining } from '#lib/device-store.js';
import type { Prescription } from '#lib/programs/programs.js';
import {
	choice,
	expectChosen,
	expectFormWithPlanOf,
	expectNumbers,
	expectSwapped,
	form,
	openLoggingWith,
	openPicker,
	pick,
	taps,
	type SwapWorld
} from '#lib/testing/swap-screen.js';
import { holdHistory } from '#lib/testing/fake-router.svelte.js';
import {
	givenDayPlanned,
	logSets,
	openLoggingPage,
	placeOf
} from '#lib/testing/training-screen.js';

async function chooses({ picked }: SwapWorld, option: string, button: string) {
	await choice(picked).getByRole('radio', { name: option, exact: true }).click();
	await choice(picked).getByRole('button', { name: button, exact: true }).click();
}

async function expectPlanned(world: SwapWorld, exercise: string, sets: number) {
	const programs = await devicePrograms();
	const [{ workoutDayId }] = world.planned;
	await expect
		.poll(async () => (await programs.prescriptions(workoutDayId)).map(planOf))
		.toEqual([[exercise, sets]]);
}

async function expectBothPlanned(world: SwapWorld, exercise: string, sets: number) {
	const training = await deviceTraining();
	await expectPlanned(world, exercise, sets);
	const page = await training.logging(await placeOf(1, 1)).read();
	expect(page?.exercises.map(({ exercise, boxes }) => [exercise, boxes.length])).toEqual([
		[exercise, sets]
	]);
	const main = world.screen.getByRole('main');
	await expect.element(main.getByRole('heading').filter({ hasText: exercise })).toBeVisible();
	await expect
		.poll(() => main.getByRole('button', { name: /^Set \d+\b/ }).elements().length)
		.toBe(sets);
}

const planOf = ({ exercise, sets }: Prescription) => [exercise, sets];

Given('the logging page with {string}', openLoggingWith);

Given(
	/^the Owner swaps "([^"]*)" at (\d+) × (\d+)–(\d+) to "([^"]*)"$/,
	async (world: SwapWorld, exercise: string, ...cells: string[]) => {
		const [sets, from, to] = cells.slice(0, 3).map(Number);
		await givenDayPlanned('Push', [{ exercise, plan: { sets, from, to } }]);
		await openLoggingPage(world);
		world.swapping = exercise;
		await pick(world, cells[3]);
	}
);

Given(
	"today's plan holds {string} and {string}",
	async (world: SwapWorld, first: string, second: string) => {
		await givenDayPlanned('Push', [{ exercise: first }, { exercise: second }]);
		await openLoggingPage(world);
	}
);

Given(
	/^the Owner is updating "([^"]*)", to swap "([^"]*)" at (\d+) × (\d+)–(\d+) to "([^"]*)"$/,
	async (world: SwapWorld, day: string, exercise: string, ...cells: string[]) => {
		const [sets, from, to] = cells.slice(0, 3).map(Number);
		world.planned = await givenDayPlanned('Push', [{ exercise, plan: { sets, from, to } }]);
		await openLoggingPage(world);
		world.swapping = exercise;
		await pick(world, cells[3]);
		await chooses(world, 'Update the Workout Day', 'Swap');
		const subtitle = `Update ${day}`;
		await expect.element(form(world.picked).getByText(subtitle, { exact: true })).toBeVisible();
	}
);

Given(
	'a Lifting Session {string} in progress, with the Owner updating {string} to swap {string} to {string}',
	async (world: SwapWorld, day: string, updated: string, from: string, to: string) => {
		world.planned = await givenDayPlanned(day, [{ exercise: from }, { exercise: 'Cable Fly' }]);
		await logSets(world.planned[1], ['20 × 12']);
		await openLoggingPage(world);
		world.swapping = from;
		await pick(world, to);
		await chooses(world, 'Update the Workout Day', 'Swap');
		await expect.element(form(to).getByText(`Update ${updated}`, { exact: true })).toBeVisible();
	}
);

Given(
	'another Device removed {string} from {string} in the meantime',
	async (world: SwapWorld, exercise: string, day: string) => {
		const held = world.planned.find((one) => one.exercise === exercise);
		if (!held) throw new Error(`${day} does not hold ${exercise}`);
		const removed = await (await devicePrograms()).removePrescription(held.id);
		if (!removed.ok) throw new Error(`could not remove ${exercise}: ${removed.problem}`);
	}
);

When(
	'the Owner looks for an Exercise to swap {string} with',
	async (world: SwapWorld, exercise: string) => {
		await openPicker(world, exercise);
	}
);

When('the Owner swaps it to {string}', async (world: SwapWorld, exercise: string) => {
	await pick(world, exercise);
});

When(
	'the Owner swaps it to {string} for this Lifting Session only',
	async (world: SwapWorld, exercise: string) => {
		await pick(world, exercise);
		await chooses(world, 'This Lifting Session only', 'Swap');
		await taps(world, 'Save');
	}
);

When('the Owner chooses to update the Workout Day', async (world: SwapWorld) => {
	await chooses(world, 'Update the Workout Day', 'Swap');
});

When('the Owner undoes the Swap', async () => {
	await browser.getByRole('button', { name: 'Undo', exact: true }).click();
});

When('the Owner saves the Swap', async (world: SwapWorld) => {
	await taps(world, 'Save');
});

When('the Owner enters {int} Sets and double-taps Save', async (world: SwapWorld, sets: number) => {
	await form(world.picked).getByRole('textbox', { name: 'Sets' }).fill(String(sets));
	const save = form(world.picked).getByRole('button', { name: 'Save', exact: true }).element();
	const tap = () =>
		save.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
	const letFirstSaveEnd = holdHistory();
	tap();
	await expectPlanned(world, world.picked, sets);
	tap();
	letFirstSaveEnd();
});

Then(
	'the Swap is for this Lifting Session only, unless the Owner chooses to update the Workout Day',
	async (world: SwapWorld) => {
		await expectChosen(world, 'This Lifting Session only', 'Update the Workout Day');
	}
);

Then(
	'the Owner can go on with {string} for this Lifting Session only, at the Sets and range of {string}',
	async (world: SwapWorld, exercise: string, old: string) => {
		await taps(world, 'Swap');
		await expectFormWithPlanOf(world, exercise, 'This Lifting Session only', old);
	}
);

Then(
	'saving it shows {string}, with {string} and Undo',
	async (world: SwapWorld, exercise: string, text: string) => {
		await taps(world, 'Save');
		await expectSwapped(world, exercise, text);
	}
);

Then(
	'the Owner can still make that Swap, which shows {string}, with {string} and Undo',
	async (world: SwapWorld, exercise: string, text: string) => {
		await taps(world, 'Swap');
		await taps(world, 'Save');
		await expectSwapped(world, exercise, text);
	}
);

Then(
	'the Owner is told {string}, can undo it, and no question is left open',
	async (world: SwapWorld, text: string) => {
		await expectSwapped(world, world.picked, text);
		await expect
			.element(browser.getByRole('dialog').or(browser.getByRole('alertdialog')))
			.not.toBeInTheDocument();
	}
);

Then(
	'the logging page shows {string} and not {string}',
	async (world: SwapWorld, shown: string, gone: string) => {
		const titles = world.screen.getByRole('main').getByRole('heading');
		await expect.element(titles.filter({ hasText: shown })).toBeVisible();
		await expect.element(titles.filter({ hasText: gone })).not.toBeInTheDocument();
	}
);

Then(
	'the logging page and {string} in the Program both show {string} with {int} Sets',
	async (world: SwapWorld, _day: string, exercise: string, sets: number) => {
		await expectBothPlanned(world, exercise, sets);
	}
);

Then(
	'the Swap can be for this Lifting Session only, and not update the Workout Day',
	async (world: SwapWorld) => {
		const [offered, gone] = ['This Lifting Session only', 'Update the Workout Day'];
		const options = choice(world.picked).getByRole('radio');
		await expect.element(options).toHaveAccessibleName(offered);
		await expect
			.element(choice(world.picked).getByRole('radio', { name: gone }))
			.not.toBeInTheDocument();
	}
);

Then(
	'the app asks for the plan of {string} in {string}, starting at {int} Sets of {int} to {int} reps',
	async (_world: SwapWorld, title: string, day: string, ...numbers: number[]) => {
		await expect.element(form(title).getByText(`Update ${day}`, { exact: true })).toBeVisible();
		await expectNumbers(title, numbers);
	}
);

Then("{string} can't be picked", async (world: SwapWorld, exercise: string) => {
	const picker = world.screen.getByRole('dialog', { name: /^Swap / });
	await picker.getByRole('searchbox').fill(exercise);
	await expect.element(picker.getByRole('radio', { name: exercise, exact: true })).toBeDisabled();
});
