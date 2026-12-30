import { Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import { commands, page as browser } from 'vitest/browser';
import { boxOf, middleOf, twoFrames } from '#lib/testing/measure.js';
import {
	chooseInMenu,
	expectOneCard,
	finishDay,
	givenDayPlanned,
	givenSupersetPlanned,
	givenTrainableProgram,
	logSets,
	openCycleDayPage,
	placeOf,
	openPage,
	skipUntil,
	startCycleOf,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

type SupersetScreen = World & { together: string[] };

const main = (world: World) => world.screen.getByRole('main');

async function openNextDay(world: World, name: string) {
	await openPage(world, '/');
	const next = main(world)
		.getByRole('listitem')
		.filter({ hasText: 'Next' })
		.filter({ hasText: name });
	await next.getByText(name, { exact: true }).click();
}

Given('the page of the next Cycle Day, {string}', async (world: World, name: string) => {
	await startCycleOf(await givenTrainableProgram('Push Pull Legs'));
	await openNextDay(world, name);
});

Given(
	'the next Cycle Day, {string}, plans {string} and {string} as a Superset',
	async (world: SupersetScreen, name: string, ...exercises: string[]) => {
		await givenSupersetPlanned(name, exercises);
		world.together = exercises;
		world.opens = () => openCycleDayPage(world, 1, 1);
	}
);

const SIX_EXERCISES = [
	'Barbell Bench Press',
	'Dumbbell Shoulder Press',
	'Cable Fly',
	'Dumbbell Fly',
	'Push-Up',
	'Pec Deck'
];

Given(
	'the page of the next Cycle Day, {string}, with {int} Exercises',
	async (world: World, name: string, count: number) => {
		await browser.viewport(412, 892);
		const held = SIX_EXERCISES.slice(0, count).map((exercise) => ({ exercise }));
		if (held.length !== count) throw new Error(`This step knows no ${count} Exercises`);
		await givenDayPlanned(name, held);
		await openNextDay(world, name);
	}
);

function isOverASet(world: World, place: DOMRect) {
	const x = place.x + place.width / 2;
	const y = middleOf(place);
	return main(world)
		.getByRole('button', { name: /^Set \d+\b/, includeHidden: true })
		.elements()
		.map(boxOf)
		.some((set) => x > set.left && x < set.right && y > set.top && y < set.bottom);
}

When(
	'the Owner taps Start twice at the same place, {int} ms apart',
	async (world: World, ms: number) => {
		const start = main(world).getByRole('link', { name: 'Start', exact: true });
		await expect.element(start).toBeVisible();
		const place = boxOf(start.element());
		await commands.doubleTap(start.selector, ms);
		await twoFrames();
		await vi.waitFor(() => {
			if (!isOverASet(world, place)) throw new Error('No Set is where Start was');
		});
	}
);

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

When('the Owner skips this Cycle Day', async (world: World) => {
	await chooseInMenu(world, 'More actions', 'Skip this Cycle Day');
});

When('the Owner undoes the skip', async (world: World) => {
	await world.screen.getByRole('status').getByRole('button', { name: 'Undo', exact: true }).click();
});

When('the Owner opens it and redoes it', async (world: World) => {
	await world.opens!();
	await chooseInMenu(world, 'More actions', 'Redo this Cycle Day');
});

Then('no Set is logged there', async (world: World) => {
	const boxes = main(world)
		.getByRole('group', { name: /^Sets of / })
		.getByRole('button');
	await expect.element(boxes.first()).toBeVisible();
	for (const box of boxes.elements())
		await expect.element(box).toHaveAccessibleName(/^Set \d+, not logged(,|$)/);
});

Then(
	'the Owner is back on Home, told {string}, and can undo it',
	async (world: World, text: string) => {
		await expect
			.element(main(world).getByRole('heading', { level: 1, name: 'Home', exact: true }))
			.toBeInTheDocument();
		const snackbar = world.screen.getByRole('status');
		await expect.element(snackbar.getByText(text, { exact: true }).first()).toBeVisible();
		await expect.element(snackbar.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
	}
);

Then(
	'the page shows {string}, {string}, {string} with {string}, and the Owner can start it',
	async (world: World, name: string, place: string, exercise: string, plan: string) => {
		const page = main(world);
		await expect.element(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
		await expect.element(page.getByText(place, { exact: true })).toBeVisible();
		const card = page.getByRole('listitem').filter({ hasText: exercise });
		await expect.element(card.getByText(plan, { exact: true })).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Start', exact: true })).toBeVisible();
	}
);

async function expectInMenu(world: World, label: string) {
	await main(world).getByRole('button', { name: 'More actions', exact: true }).click();
	await expect
		.element(world.screen.getByRole('menuitem', { name: label, exact: true }))
		.toBeVisible();
}

Then('the Owner can skip it', async (world: World) => {
	await expectInMenu(world, 'Skip this Cycle Day');
});

Then('the Owner can redo it', async (world: World) => {
	await expectInMenu(world, 'Redo this Cycle Day');
});

Then(
	'the Owner can neither skip nor redo the Cycle Day {string}',
	async (world: World, name: string) => {
		await expect
			.element(main(world).getByRole('heading', { level: 1, name, exact: true }))
			.toBeInTheDocument();
		expect(
			main(world).getByRole('button', { name: 'More actions', exact: true }).elements()
		).toHaveLength(0);
	}
);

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

Then('no Set can be changed', (world: World) => {
	const list = exercises(world);
	expect(list.getByRole('button').elements()).toHaveLength(0);
	expect(list.getByRole('link').elements()).toHaveLength(0);
	expect(list.element().querySelectorAll('[tabindex], [onclick]')).toHaveLength(0);
});

Then(
	'the Owner sees both together, and a screen reader hears {string}',
	async (world: SupersetScreen, label: string) => {
		await expectOneCard(world, world.together, label);
	}
);

Then('no question is in the way', async () => {
	for (const role of ['dialog', 'alertdialog'] as const)
		await expect.element(browser.getByRole(role)).not.toBeInTheDocument();
});
