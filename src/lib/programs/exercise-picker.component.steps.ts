import { Given, Then, When, defineParameterType } from 'quickpickle';
import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { commands } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { deviceExercises, devicePrograms } from '#lib/device-store.js';
import { MUSCLE_GROUPS } from '#lib/exercises/muscles.js';
import { back, page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import { colorOf, colourOfToken } from '#lib/testing/measure.js';
import { expectStateLayer, holdPress } from '#lib/testing/press.js';
import RoutedPages from '#lib/testing/RoutedPages.svelte';
import ProgramPage from '../../routes/programs/[program]/+page.svelte';

interface World {
	screen: RenderResult<Component, typeof AppShell>;
	programId: string;
	day: string;
	afterFirstBack: { groups: boolean; subtitle: string | undefined; ticked: string[] };
	ticked: string;
	chestNamed: (word: string) => string[];
	press?: Promise<void>;
}

defineParameterType({ name: 'muscle group', regexp: /Chest|Back|Shoulders|Arms|Legs|Core/ });

const main = (world: World) => world.screen.getByRole('main');
const picker = (world: World, title = `Add to ${world.day}`) =>
	world.screen.getByRole('dialog', { name: title, exact: true });
const groupButton = (world: World, group: string) =>
	picker(world).getByRole('button', { name: new RegExp(`^${group} \\d+$`) });
const checkbox = (world: World, name: string) =>
	picker(world).getByRole('checkbox', { name, exact: true });
const closeButton = (world: World) =>
	picker(world).getByRole('button', { name: 'Close', exact: true });
const stepBack = (world: World) =>
	picker(world).getByRole('button', { name: 'Back to Muscle Groups', exact: true });
const chip = (world: World, equipment: string) =>
	picker(world)
		.getByRole('group', { name: 'Equipment', exact: true })
		.getByRole('button', { name: equipment, exact: true });
const sectionHeadings = (world: World) =>
	picker(world)
		.getByRole('heading', { level: 3 })
		.elements()
		.map((heading) => heading.textContent?.trim() ?? '');
const shownNames = (world: World) =>
	picker(world)
		.getByRole('checkbox')
		.elements()
		.map((box) => document.getElementById(box.getAttribute('aria-labelledby') ?? '')?.textContent)
		.map((name) => name?.trim() ?? '');
const subtitle = (world: World) => picker(world).getByText(/ selected$/);

async function exerciseId(name: string) {
	const exercises = await deviceExercises();
	const found = (await exercises.list()).find((exercise) => exercise.name === name);
	if (found) return found.id;
	const added = await exercises.add({
		name,
		primaryMuscle: 'chest',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(`could not add ${name}: ${added.problem}`);
	return added.id;
}

async function givenDayHolding(world: World, day: string, names: string[]) {
	const programs = await devicePrograms();
	const created = await programs.create({ name: `Program of ${day}`, perWeek: 4 });
	if (!created.ok) throw new Error(`could not create a Program: ${created.problem}`);
	world.programId = created.id;
	world.day = day;
	const [first] = await programs.workoutDays(created.id);
	const renamed = await programs.renameWorkoutDay(first.id, day);
	if (!renamed.ok) throw new Error(`could not name the Workout Day ${day}: ${renamed.problem}`);
	const ids = await Promise.all(names.map(exerciseId));
	const added = await programs.addPrescriptions({ ...first, name: day }, ids);
	if (!added.ok) throw new Error(`could not add to ${day}: ${added.problem}`);
	await exerciseId('Cable Fly');
}

async function openProgram(world: World) {
	const path = `/programs/${world.programId}`;
	await resetRouter(path);
	router.params = { program: world.programId };
	world.screen = await render(
		RoutedPages,
		{ pages: { [path]: ProgramPage } },
		{ wrapper: AppShell }
	);
	await vi.waitFor(() => main(world).getByRole('tablist', { name: 'Workout Days' }).element());
}

async function openPicker(world: World, title?: string) {
	await main(world).getByRole('button', { name: 'Add Exercise', exact: true }).click();
	await expect.element(picker(world, title)).toBeVisible();
}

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

async function openGroup(world: World, group: string) {
	await groupButton(world, group).click();
	await expect.element(stepBack(world)).toBeVisible();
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
		await givenDayHolding(world, day, []);
		await openProgram(world);
		await openPicker(world);
		await openGroup(world, group);
		await expect.poll(() => shownNames(world)).toContain('Cable Fly');
		const names = shownNames(world);
		world.chestNamed = (word) => names.filter((name) => name.split(/[\s-]/).includes(word));
	}
);

Given(
	'the picker for {string} is open, showing ✕ and the title {string}',
	async (world: World, day: string, title: string) => {
		await givenDayHolding(world, day, []);
		await openProgram(world);
		await openPicker(world);
		await expect.element(closeButton(world)).toBeVisible();
		await expect
			.element(picker(world).getByRole('heading', { name: title, exact: true }))
			.toBeVisible();
	}
);

async function saveAndWatchTheExit(world: World) {
	const dialog = picker(world).element();
	const frames: { moving: boolean; same: boolean }[] = [];
	const root = document.documentElement.style;
	root.setProperty('--motion-exit-duration', '400ms');
	await commands.emulateMotion('no-preference');
	try {
		await Promise.all(dialog.getAnimations({ subtree: true }).map((shown) => shown.finished));
		const before = dialog.textContent ?? '';
		await picker(world).getByRole('button', { name: 'Save', exact: true }).click();
		await vi.waitFor(() => expect((dialog as HTMLElement).inert).toBe(true), { interval: 5 });
		while (dialog.isConnected) {
			const moving = dialog
				.getAnimations({ subtree: true })
				.some(
					(animation) =>
						animation.playState === 'running' &&
						(animation.effect as KeyframeEffect).target !== dialog
				);
			frames.push({ moving, same: dialog.textContent === before });
			await new Promise((resolve) => requestAnimationFrame(resolve));
		}
	} finally {
		root.removeProperty('--motion-exit-duration');
		await commands.emulateMotion('reduce');
	}
	expect(frames.length).toBeGreaterThan(0);
	expect(frames.filter((frame) => frame.moving)).toEqual([]);
	expect(frames.filter((frame) => !frame.same)).toEqual([]);
}

When(
	'the Owner opens {string}, opens {muscle group}, ticks {string} and {string} and taps Save',
	async (world: World, title: string, group: string, ...names: string[]) => {
		await openPicker(world, title);
		await openGroup(world, group);
		await picker(world).getByRole('searchbox').fill('Fly');
		for (const name of names) await checkbox(world, name).click();
		await saveAndWatchTheExit(world);
		await expect.element(picker(world)).not.toBeInTheDocument();
		expect(router.url.pathname).toBe(`/programs/${world.programId}`);
	}
);

When(
	'the Owner opens {string} at {muscle group}',
	async (world: World, title: string, group: string) => {
		await openPicker(world, title);
		await openGroup(world, group);
	}
);

When('the Owner opens {muscle group}', async (world: World, group: string) => {
	await groupButton(world, group).click();
	await expect.element(stepBack(world)).toHaveFocus();
});

When('the Owner taps the chip {string}', async (world: World, equipment: string) => {
	await chip(world, equipment).click();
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
	"{string} is ticked, can't be changed and reads {string}",
	async (world: World, name: string, support: string) => {
		const box = checkbox(world, name);
		await expect.element(box).toBeChecked();
		await expect.element(box).toBeDisabled();
		await expect.element(box).toHaveAccessibleDescription(support);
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

Then(
	'the top bar shows ← in place of ✕, and the title {string}',
	async (world: World, title: string) => {
		await expect.element(stepBack(world)).toBeVisible();
		await expect.element(closeButton(world)).not.toBeInTheDocument();
		await expect
			.element(picker(world).getByRole('heading', { name: title, exact: true }))
			.toBeVisible();
	}
);

Then('only the group {string} shows, with its count', async (world: World, equipment: string) => {
	const names = world.chestNamed(equipment);
	expect(names.length).toBeGreaterThan(1);
	await expect.poll(() => sectionHeadings(world)).toEqual([`${equipment} · ${names.length}`]);
	expect(shownNames(world).toSorted()).toEqual(names.toSorted());
});

Then('the chip {string} is selected', async (world: World, equipment: string) => {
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
});

const pickerBody = (world: World) => picker(world).element().querySelector<HTMLElement>('.body')!;
const pickerTopBar = (world: World) =>
	picker(world).element().querySelector<HTMLElement>('header')!;
const pickerSearchBand = (world: World) =>
	picker(world).getByRole('searchbox').element().closest<HTMLElement>('.search')!;
const pickerRow = (world: World, name: string) =>
	checkbox(world, name).element().closest<HTMLElement>('label')!;

function colourOf(token: string) {
	const probe = document.createElement('div');
	probe.style.background = `var(${token})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).backgroundColor;
	probe.remove();
	return colour;
}

async function scrollPickerBy(world: World, px: number) {
	const body = pickerBody(world);
	const steps = 8;
	for (let step = 0; step < steps; step++) {
		body.scrollTop += px / steps;
		body.dispatchEvent(new Event('scroll'));
		await new Promise(requestAnimationFrame);
		await new Promise(requestAnimationFrame);
	}
}

When('the Owner scrolls the picker down by {int} px', async (world: World, px: number) => {
	await expect
		.poll(() => pickerBody(world).scrollHeight - pickerBody(world).clientHeight)
		.toBeGreaterThan(px);
	await scrollPickerBy(world, px);
});

When('the Owner scrolls the picker up by {int} px', async (world: World, px: number) => {
	await scrollPickerBy(world, -px);
});

Then("the picker's search bar is out of sight under its top bar", async (world: World) => {
	await expect
		.poll(() => pickerSearchBand(world).getBoundingClientRect().bottom)
		.toBeLessThanOrEqual(pickerTopBar(world).getBoundingClientRect().bottom);
});

async function expectSearchBandUnderTopBar(world: World) {
	await expect
		.poll(
			() =>
				pickerSearchBand(world).getBoundingClientRect().top -
				pickerTopBar(world).getBoundingClientRect().bottom
		)
		.toBe(0);
}

Then("the picker's search bar shows right under its top bar", async (world: World) => {
	await expectSearchBandUnderTopBar(world);
});

Then(
	"the picker's search bar shows right under its top bar, in the scrolled top bar colour",
	async (world: World) => {
		await expectSearchBandUnderTopBar(world);
		await expect
			.poll(() => getComputedStyle(pickerSearchBand(world)).backgroundColor)
			.toBe(colourOf('--surface-container'));
	}
);

Then("the picker's top bar is not in the scrolled top bar colour", (world: World) => {
	expect(getComputedStyle(pickerTopBar(world)).backgroundColor).not.toBe(
		colourOf('--surface-container')
	);
});

Then("the picker's top bar is in the scrolled top bar colour", async (world: World) => {
	await expect
		.poll(() => getComputedStyle(pickerTopBar(world)).backgroundColor)
		.toBe(colourOf('--surface-container'));
});

Given("the picker's search field has the focus", async (world: World) => {
	const field = picker(world).getByRole('searchbox');
	await field.click();
	await expect.element(field).toHaveFocus();
});

When('the Owner holds a press on the picker row {string}', async (world: World, name: string) => {
	await expect.element(checkbox(world, name)).toBeInTheDocument();
	pickerRow(world, name).scrollIntoView({ block: 'center' });
	world.press = holdPress(picker(world).getByText(name, { exact: true }));
});

Then(
	'the picker row {string} shows a state layer as wide as the picker',
	async (world: World, name: string) => {
		const row = pickerRow(world, name);
		expect(row.getBoundingClientRect().width).toBe(
			picker(world).element().getBoundingClientRect().width
		);
		await expectStateLayer(row, world.press!);
	}
);

const countOf = (element: Element) => {
	const count = element.querySelector('span');
	expect(count?.textContent).toMatch(/\d+/);
	return count!;
};

Then(
	'the counts of {string} and {string} in the picker are muted',
	async (world: World, ...groups: string[]) => {
		for (const group of groups) {
			await expect.element(groupButton(world, group)).toBeVisible();
			const count = countOf(groupButton(world, group).element());
			expect(colorOf(count), group).toBe(colourOfToken('--muted'));
		}
	}
);

Then('the chip {string} has an accent check mark', async (world: World, equipment: string) => {
	await expect.element(chip(world, equipment)).toHaveAttribute('aria-pressed', 'true');
	const mark = chip(world, equipment).element().querySelector('svg')!;
	expect(colorOf(mark)).toBe(colourOfToken('--accent'));
	expect(colorOf(mark.closest('button')!.firstElementChild!)).toBe(colourOfToken('--ink'));
});

Then(
	'the group {string} has an accent name and a muted count',
	async (world: World, equipment: string) => {
		const heading = picker(world).getByRole('heading', {
			level: 3,
			name: new RegExp(`^${equipment} · \\d+$`)
		});
		await expect.element(heading).toBeVisible();
		expect(colorOf(heading.element())).toBe(colourOfToken('--accent'));
		expect(colorOf(countOf(heading.element()))).toBe(colourOfToken('--muted'));
	}
);
