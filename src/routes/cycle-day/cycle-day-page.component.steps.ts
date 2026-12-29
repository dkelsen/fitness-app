import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	chooseInMenu,
	finishDay,
	givenDayPlanned,
	givenTrainableProgram,
	logSets,
	openCycleDayPage,
	placeOf,
	openPage,
	skipUntil,
	startCycleOf,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

const ABOVE_SHARED_STEP = 1;

const main = (world: World) => world.screen.getByRole('main');

Given('the page of the next Cycle Day, {string}', async (world: World, name: string) => {
	await startCycleOf(await givenTrainableProgram('Push Pull Legs'));
	await openPage(world, '/');
	const next = main(world)
		.getByRole('listitem')
		.filter({ hasText: 'Next' })
		.filter({ hasText: name });
	await next.getByText(name, { exact: true }).click();
});

Given(
	'Cycle Day {int} of Cycle Week {int}, {string}, is next, with {string} at {int} × {int}–{int}',
	async (
		world: World,
		day: number,
		week: number,
		name: string,
		exercise: string,
		...plan: number[]
	) => {
		const [sets, from, to] = plan;
		await givenDayPlanned(name, [{ exercise, plan: { sets, from, to } }]);
		await skipUntil(week, day);
		world.opens = () => openCycleDayPage(world, week, day);
	}
);

Given(
	'Cycle Day {int} is done with {string} at {int} × {int} and {int} × {int}, and Set {int} not logged',
	async (world: World, day: number, exercise: string, ...sets: number[]) => {
		const [weight, count, secondWeight, secondCount, missing] = sets;
		const [planned] = await givenDayPlanned('Push', [{ exercise }]);
		if (planned.sets !== missing) throw new Error(`Push plans ${planned.sets} Sets`);
		const place = await placeOf(1, day);
		const texts = [`${weight} × ${count}`, `${secondWeight} × ${secondCount}`];
		await logSets(planned, texts, place);
		await finishDay(place);
		world.opens = () => openCycleDayPage(world, 1, day);
	}
);

When('the Owner opens Cycle Day {int}', async (world: World, day: number) => {
	await main(world)
		.getByRole('link', { name: new RegExp(`^Cycle Day ${day}\\b`) })
		.click();
	await expect
		.element(main(world).getByRole('button', { name: 'Back', exact: true }))
		.toBeVisible();
});

When(
	'the Owner taps "Skip this Cycle Day"',
	async (world: World) => {
		await main(world).getByRole('button', { name: 'More actions', exact: true }).click();
		await world.screen.getByRole('menuitem', { name: 'Skip this Cycle Day', exact: true }).click();
	},
	ABOVE_SHARED_STEP
);

When('the Owner opens it and taps {string}', async (world: World, item: string) => {
	await world.opens!();
	await chooseInMenu(world, 'More actions', item);
});

Then('no Set is logged there', async (world: World) => {
	const boxes = main(world)
		.getByRole('group', { name: /^Sets of / })
		.getByRole('button');
	await expect.element(boxes.first()).toBeVisible();
	for (const box of boxes.elements())
		await expect.element(box).toHaveAccessibleName(/^Set \d+, not logged(,|$)/);
});

Then('Home shows with the snackbar {string} and Undo', async (world: World, text: string) => {
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'Home', exact: true }))
		.toBeInTheDocument();
	const snackbar = world.screen.getByRole('status');
	await expect.element(snackbar.getByText(text, { exact: true }).first()).toBeVisible();
	await expect.element(snackbar.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
});

Then(
	'the page shows {string}, {string}, {string} with {string}, and Start',
	async (world: World, name: string, place: string, exercise: string, plan: string) => {
		const page = main(world);
		await expect.element(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
		await expect.element(page.getByText(place, { exact: true })).toBeVisible();
		const card = page.getByRole('listitem').filter({ hasText: exercise });
		await expect.element(card.getByText(plan, { exact: true })).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Start', exact: true })).toBeVisible();
	}
);

Then('its menu offers {string}', async (world: World, label: string) => {
	await main(world).getByRole('button', { name: 'More actions', exact: true }).click();
	await expect
		.element(world.screen.getByRole('menuitem', { name: label, exact: true }))
		.toBeVisible();
});

Then('the page of the Cycle Day {string} has no ⋮ menu', async (world: World, name: string) => {
	await expect
		.element(main(world).getByRole('heading', { level: 1, name, exact: true }))
		.toBeInTheDocument();
	expect(
		main(world).getByRole('button', { name: 'More actions', exact: true }).elements()
	).toHaveLength(0);
});

const exercises = (world: World) =>
	main(world).getByRole('list', { name: 'Exercises', exact: true });

Then(
	'the page shows {string} and {string}, {string}, {string} for {string}',
	async (world: World, state: string, ...rest: string[]) => {
		const exercise = rest.pop()!;
		await expect.element(main(world).getByText(new RegExp(`·\\s${state}$`))).toBeVisible();
		const sets = exercises(world).getByRole('list', { name: `Sets of ${exercise}`, exact: true });
		await expect.element(sets).toBeVisible();
		const shown = sets.getByRole('listitem').elements();
		expect(shown.map((box) => box.textContent?.trim())).toEqual(rest);
	}
);

Then('no Set can be tapped', (world: World) => {
	const list = exercises(world);
	expect(list.getByRole('button').elements()).toHaveLength(0);
	expect(list.getByRole('link').elements()).toHaveLength(0);
	expect(list.element().querySelectorAll('[tabindex], [onclick]')).toHaveLength(0);
});
