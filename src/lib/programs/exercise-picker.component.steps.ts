import { Given, Then, When, defineParameterType } from 'quickpickle';
import { expect } from 'vitest';
import { MUSCLE_GROUPS } from '#lib/exercises/muscles.js';
import { back, page as router } from '#lib/testing/fake-router.svelte.js';
import {
	checkbox,
	closeButton,
	expectSearchBandUnderTopBar,
	givenDayHolding,
	groupButton,
	main,
	openGroup,
	openPicker,
	openPickerAt,
	openProgram,
	picker,
	scrollPickerDownBy,
	scrollPickerBy,
	shownNames,
	stepBack,
	type PickerWorld
} from '#lib/testing/picker-screen.js';

interface World extends PickerWorld {
	afterFirstBack: { groups: boolean; subtitle: string | undefined; ticked: string[] };
	ticked: string;
	chestNamed: (word: string) => string[];
}

defineParameterType({ name: 'muscle group', regexp: /Chest|Back|Shoulders|Arms|Legs|Core/ });

const chip = (world: World, equipment: string) =>
	picker(world)
		.getByRole('group', { name: 'Equipment', exact: true })
		.getByRole('button', { name: equipment, exact: true });
const sectionHeadings = (world: World) =>
	picker(world)
		.getByRole('heading', { level: 3 })
		.elements()
		.map((heading) => heading.textContent?.trim() ?? '');
const subtitle = (world: World) => picker(world).getByText(/ selected$/);

async function tickedNamed(world: World, name: string) {
	const search = picker(world).getByRole('searchbox');
	await search.fill(name);
	await expect.element(checkbox(world, name)).toBeVisible();
	const ticked = picker(world)
		.getByRole('checkbox', { checked: true })
		.elements()
		.map((box) => box.getAttribute('aria-labelledby') ?? '')
		.map((id) => document.getElementById(id)?.textContent?.trim() ?? '');
	await search.fill('');
	await expect.element(search).toHaveValue('');
	await back();
	await expect.element(search).not.toHaveFocus();
	return ticked;
}

function rowsOf(world: World) {
	return main(world)
		.getByRole('list', { name: `Exercises in ${world.day}`, exact: true })
		.getByRole('listitem')
		.elements()
		.map((element) => element.textContent?.trim() ?? '');
}

Given(
	'the Workout Day {string} holds {string}',
	async (world: World, day: string, name: string) => {
		await givenDayHolding(world, day, [name]);
		await openProgram(world);
	}
);

Given(
	'the picker for {string} is open at {muscle group} with {string} ticked',
	async (world: World, day: string, group: string, name: string) => {
		await givenDayHolding(world, day, []);
		await openProgram(world);
		await openPicker(world);
		await openGroup(world, group);
		const search = picker(world).getByRole('searchbox');
		await search.click();
		await back();
		await expect.element(search).not.toHaveFocus();
		await expect.element(stepBack(world)).toBeVisible();
		await search.fill(name);
		await checkbox(world, name).click();
		await expect.element(checkbox(world, name)).toBeChecked();
		await back();
		await expect.element(search).toHaveValue('');
		await expect.element(search).not.toHaveFocus();
		await expect.element(stepBack(world)).toBeVisible();
		await expect.element(checkbox(world, name)).toBeChecked();
		world.ticked = name;
	}
);

Given(
	'the picker for {string} is open at {muscle group}',
	async (world: World, day: string, group: string) => {
		await openPickerAt(world, day, group);
		const names = shownNames(world);
		world.chestNamed = (word) => names.filter((name) => name.split(/[\s-]/).includes(word));
	}
);

When('the Owner opens {muscle group}', async (world: World, group: string) => {
	await groupButton(world, group).click();
	await expect.element(stepBack(world)).toHaveFocus();
});

When('the Owner goes Back twice', async (world: World) => {
	await back();
	await expect.element(groupButton(world, 'Chest')).toBeVisible();
	const groups = MUSCLE_GROUPS.every(({ name }) => groupButton(world, name).query() !== null);
	const shownSubtitle = subtitle(world).query()?.textContent?.trim();
	const ticked = await tickedNamed(world, world.ticked);
	world.afterFirstBack = { groups, subtitle: shownSubtitle, ticked };
	await expect.element(groupButton(world, 'Chest')).toBeVisible();
	await back();
});

Then(
	'{string} shows {string}, {string}, {string}',
	async (world: World, day: string, ...names: string[]) => {
		await expect.element(main(world).getByRole('tab', { name: day, exact: true })).toBeVisible();
		await expect.poll(() => rowsOf(world).length).toBe(names.length);
		const rows = rowsOf(world);
		names.forEach((name, at) => expect(rows[at]).toMatch(new RegExp(`(^|\\s)${name}\\b`)));
	}
);

Then(
	'the first Back shows the Muscle Groups with {string} still ticked',
	(world: World, name: string) => {
		expect(world.afterFirstBack).toEqual({
			groups: true,
			subtitle: '1 selected',
			ticked: [name]
		});
	}
);

Then('the second Back asks {string}', async (world: World, headline: string) => {
	await expect
		.element(world.screen.getByRole('alertdialog', { name: headline, exact: true }))
		.toBeVisible();
	await expect.element(picker(world)).toBeInTheDocument();
});

Then('only the group {string} shows, with its count', async (world: World, equipment: string) => {
	const names = world.chestNamed(equipment);
	expect(names.length).toBeGreaterThan(1);
	await expect.poll(() => sectionHeadings(world)).toEqual([`${equipment} · ${names.length}`]);
	expect(shownNames(world).toSorted()).toEqual(names.toSorted());
});

When('the Owner scrolls the picker down by {int} px', scrollPickerDownBy);

When('the Owner scrolls far down the picker and a little way back up', async (world: World) => {
	await scrollPickerDownBy(world, 400);
	await scrollPickerBy(world, -100);
});

Then("the Owner can still reach the picker's search", async (world: World) => {
	await expectSearchBandUnderTopBar(world);
});

Given("the picker's search field has the focus", async (world: World) => {
	const field = picker(world).getByRole('searchbox');
	await field.click();
	await expect.element(field).toHaveFocus();
});

Given('the Owner is adding Exercises to {string}', async (world: World, day: string) => {
	await givenDayHolding(world, day, []);
	await openProgram(world);
	await openPicker(world);
});

When(
	'the Owner adds {string} and {string} from {muscle group} to {string}',
	async (world: World, first: string, second: string, group: string, day: string) => {
		await openPicker(world, `Add to ${day}`);
		await openGroup(world, group);
		await picker(world).getByRole('searchbox').fill('Fly');
		for (const name of [first, second]) await checkbox(world, name).click();
		await picker(world).getByRole('button', { name: 'Save', exact: true }).click();
		await expect.element(picker(world)).not.toBeInTheDocument();
		expect(router.url.pathname).toBe(`/programs/${world.programId}`);
	}
);

When(
	'the Owner goes to add {muscle group} Exercises to {string}',
	async (world: World, group: string, day: string) => {
		await openPicker(world, `Add to ${day}`);
		await openGroup(world, group);
	}
);

When('the Owner narrows the Exercises to {string}', async (world: World, equipment: string) => {
	await chip(world, equipment).click();
});

Then(
	"the Owner sees {string} already chosen, marked {string}, and can't change it",
	async (world: World, name: string, support: string) => {
		const box = checkbox(world, name);
		await expect.element(box).toBeChecked();
		await expect.element(box).toBeDisabled();
		await expect.element(box).toHaveAccessibleDescription(support);
	}
);

Then(
	'the Owner sees {string} chosen, also while searching',
	async (world: World, equipment: string) => {
		await expect.element(chip(world, equipment)).toHaveAttribute('aria-pressed', 'true');
		const pressed = picker(world)
			.getByRole('group', { name: 'Equipment', exact: true })
			.getByRole('button', { pressed: true })
			.elements();
		expect(pressed).toHaveLength(1);
		const search = picker(world).getByRole('searchbox');
		await search.fill('Fly');
		await expect.element(chip(world, equipment)).toHaveAttribute('aria-pressed', 'true');
		await search.fill('zzzqq');
		await expect.element(picker(world).getByText('No Exercise matches “zzzqq”')).toBeVisible();
		await expect.element(chip(world, equipment)).toHaveAttribute('aria-pressed', 'true');
		await search.fill('');
		await expect.element(chip(world, equipment)).toHaveAttribute('aria-pressed', 'true');
	}
);

Then(
	'the Owner can go back to the Muscle Groups, and is still adding to {string}',
	async (world: World, day: string) => {
		await expect.element(stepBack(world)).toBeVisible();
		await expect.element(closeButton(world)).not.toBeInTheDocument();
		await expect
			.element(picker(world).getByRole('heading', { name: `Add to ${day}`, exact: true }))
			.toBeVisible();
	}
);
