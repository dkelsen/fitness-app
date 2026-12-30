import { expect, it } from 'vitest';
import { page as router } from '../testing/fake-router.svelte.js';
import {
	checkbox,
	closeButton,
	givenDayHolding,
	groupButton,
	main,
	openGroup,
	openPicker,
	openProgram,
	picker,
	saveAndWatchTheExit,
	stepBack,
	type PickerWorld
} from '../testing/picker-screen.js';

async function onPush(names: string[]) {
	const world = {} as PickerWorld;
	await givenDayHolding(world, 'Push', names);
	await openProgram(world);
	return world;
}

const rowsOf = (world: PickerWorld) =>
	main(world)
		.getByRole('list', { name: `Exercises in ${world.day}`, exact: true })
		.getByRole('listitem')
		.elements()
		.map((element) => element.textContent?.trim() ?? '');

it('Ticking two Exercises and saving', async () => {
	const world = await onPush(['Barbell Bench Press']);

	await openPicker(world, 'Add to Push');
	await openGroup(world, 'Chest');
	await picker(world).getByRole('searchbox').fill('Fly');
	for (const name of ['Cable Fly', 'Dumbbell Fly']) await checkbox(world, name).click();
	await saveAndWatchTheExit(world);
	await expect.element(picker(world)).not.toBeInTheDocument();
	expect(router.url.pathname).toBe(`/programs/${world.programId}`);

	const names = ['Barbell Bench Press', 'Cable Fly', 'Dumbbell Fly'];
	await expect.element(main(world).getByRole('tab', { name: 'Push', exact: true })).toBeVisible();
	await expect.poll(() => rowsOf(world).length).toBe(names.length);
	const rows = rowsOf(world);
	names.forEach((name, at) => expect(rows[at]).toMatch(new RegExp(`(^|\\s)${name}\\b`)));
});

it('The first step shows ✕, and a step shows ←', async () => {
	const world = await onPush([]);
	await openPicker(world);
	await expect.element(closeButton(world)).toBeVisible();
	await expect
		.element(picker(world).getByRole('heading', { name: 'Add to Push', exact: true }))
		.toBeVisible();

	await groupButton(world, 'Chest').click();
	await expect.element(stepBack(world)).toHaveFocus();

	await expect.element(stepBack(world)).toBeVisible();
	await expect.element(closeButton(world)).not.toBeInTheDocument();
	await expect
		.element(picker(world).getByRole('heading', { name: 'Add to Push', exact: true }))
		.toBeVisible();
});
