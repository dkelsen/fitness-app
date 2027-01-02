import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { deviceExercises, deviceTraining } from '#lib/device-store.js';
import { givenDaysDone } from '#lib/testing/progress-screen.js';
import { openPage, type TrainingScreen as World } from '#lib/testing/training-screen.js';

async function idOf(exercise: string): Promise<string> {
	const found = (await (await deviceExercises()).list()).find((one) => one.name === exercise);
	if (!found) throw new Error(`no Exercise is named ${exercise}`);
	return found.id;
}

async function openPageOf(world: World, exercise: string) {
	const id = await idOf(exercise);
	await openPage(world, `/exercises/${id}`, { id });
	const main = world.screen.getByRole('main');
	await expect.element(main.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
	const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
	await (await deviceTraining()).exerciseProgress(id, timeZone).read();
}

const heading = (world: World, level: number, name: string) =>
	world.screen.getByRole('main').getByRole('heading', { level, name, exact: true });

Given(
	/^the Owner opened Progress from the page of (Back Squat)$/,
	async (world: World, exercise: string) => {
		await givenDaysDone(exercise, ['29 December']);
		await openPageOf(world, exercise);
		await world.screen
			.getByRole('main')
			.getByRole('button', { name: 'Progress', exact: true })
			.click();
		await expect.element(heading(world, 2, 'History')).toBeVisible();
	}
);

Given(/^the Owner never did (Drag Curl)$/, async (_: World, name: string) => {
	const added = await (
		await deviceExercises()
	).add({ name, primaryMuscle: 'biceps', secondaryMuscles: [], timed: false });
	if (!added.ok) throw new Error(`could not add ${name}: ${added.problem}`);
});

When('the Owner goes back', async (world: World) => {
	await world.screen.getByRole('button', { name: 'Back', exact: true }).click();
});

When(/^the Owner opens the page of (Drag Curl)$/, async (world: World, exercise: string) => {
	await openPageOf(world, exercise);
});

Then(/^the page of (Back Squat) shows$/, async (world: World, exercise: string) => {
	await expect.element(heading(world, 1, exercise)).toBeVisible();
	await expect
		.element(world.screen.getByRole('main').getByRole('button', { name: 'Edit', exact: true }))
		.toBeVisible();
});

Then('the page has no link to Progress', async (world: World) => {
	const main = world.screen.getByRole('main');
	await expect.element(main.getByRole('link', { name: 'Progress' })).not.toBeInTheDocument();
	await expect.element(main.getByRole('button', { name: 'Progress' })).not.toBeInTheDocument();
});
