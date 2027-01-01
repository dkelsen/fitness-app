import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { devicePrograms } from '#lib/device-store.js';
import { dragByHandleBelow } from '../testing/held-row-screen.js';
import { swipeFullyLeft } from '../testing/press.js';
import {
	givenDayHolding,
	givenDayHoldingAs,
	openProgramPage,
	rowOf,
	rowTexts,
	type ProgramScreen as World
} from '../testing/program-screen.js';

const containing = (names: string[]): unknown[] =>
	names.map((name): unknown => expect.stringContaining(name));

Given(
	'the Workout Day {string} holds {string} at {int} × {int}–{int}',
	async (world: World, day: string, name: string, sets: number, from: number, to: number) => {
		await givenDayHoldingAs(world, day, name, { sets, from, to });
	}
);

Given(
	'the Workout Day {string} holds {string}, {string} and {string}',
	async (world: World, day: string, ...names: string[]) => {
		await givenDayHolding(world, day, names);
		await openProgramPage(world);
	}
);

Given(
	'the Workout Day {string} holds {string} and {string}',
	async (world: World, day: string, ...names: string[]) => {
		await givenDayHolding(world, day, names);
		await openProgramPage(world);
	}
);

When('the Owner opens {string}', async (world: World, name: string) => {
	expect(name).toBe(world.day);
	await openProgramPage(world);
});

async function moveByKeysAndBack(world: World, name: string) {
	const start = rowTexts(world);
	(
		rowOf(world, name).getByRole('button', { name, exact: false }).first().element() as HTMLElement
	).focus();
	await userEvent.keyboard('{ArrowRight}');
	const more = rowOf(world, name).getByRole('button', { name: `More actions for ${name}` });
	await expect.element(more).toHaveFocus();
	await userEvent.keyboard('{Escape}');
	await userEvent.keyboard('{ArrowRight}');
	const handle = rowOf(world, name).getByRole('button', { name: `Reorder ${name}`, exact: true });
	await expect.element(handle).toHaveFocus();
	await userEvent.keyboard('{ArrowDown}');
	await expect.poll(() => rowTexts(world)[1]).toContain(name);
	await expect.element(handle).toHaveFocus();
	await userEvent.keyboard('{ArrowUp}');
	await expect.poll(() => rowTexts(world)).toEqual(start);
	await expect.element(handle).toHaveFocus();
	await userEvent.keyboard('{Enter}');
	await expect.element(world.screen.getByRole('menuitem', { name: 'Move down' })).toBeVisible();
	await userEvent.keyboard('{Escape}');
	await expect.element(world.screen.getByRole('menu')).not.toBeInTheDocument();
}

When(
	'the Owner drags {string} by its handle above {string}',
	async (world: World, name: string, above: string) => {
		const handle = rowOf(world, name).getByRole('button', { name: `Reorder ${name}`, exact: true });
		await expect.element(handle).toBeVisible();
		await moveByKeysAndBack(world, above);
		const from = handle.element().getBoundingClientRect();
		const to = rowOf(world, above).element().getBoundingClientRect();
		await commands.dragBy(handle.selector, 0, to.top + 8 - (from.top + from.height / 2));
	}
);

When('the Owner swipes {string} left', async (world: World, name: string) => {
	const row = rowOf(world, name);
	await expect.element(row).toBeVisible();
	await swipeFullyLeft(row.getByRole('button', { name, exact: false }).first());
});

async function savedNames(world: World): Promise<string[]> {
	const programs = await devicePrograms();
	const days = await programs.workoutDays(world.programId);
	const day = days.find((shown) => shown.name === world.day);
	if (!day) throw new Error(`no Workout Day ${world.day}`);
	return (await programs.prescriptions(day.id)).map((prescription) => prescription.exercise);
}

When('the Owner drags {string} by its handle below {string}', dragByHandleBelow);

Then('the rows read {string}, {string}, {string}', async (world: World, ...names: string[]) => {
	await expect.poll(() => rowTexts(world)).toEqual(containing(names));
	await expect.poll(() => savedNames(world)).toEqual(names);
});

Then('{string} shows only {string}', async (world: World, day: string, name: string) => {
	expect(day).toBe(world.day);
	await expect.poll(() => rowTexts(world)).toEqual(containing([name]));
});

Then(
	'the Owner sees {string} labelled {string}, planned at {string}',
	async (world: World, name: string, label: string, plan: string) => {
		for (const part of [label, name, plan]) {
			await expect.element(rowOf(world, name).getByText(part, { exact: true })).toBeVisible();
		}
	}
);

Then('the Owner can move it down or delete it, but nothing else', async (world: World) => {
	await expect
		.poll(() =>
			world.screen
				.getByRole('menuitem')
				.elements()
				.map((item) => item.textContent?.trim())
		)
		.toEqual(['Move down', 'Delete']);
	const label = world.screen
		.getByRole('button', { expanded: true })
		.element()
		.getAttribute('aria-label');
	const name = label?.replace('More actions for ', '') ?? '';
	await world.screen.getByRole('menuitem', { name: 'Move down', exact: true }).click();
	await expect.poll(() => rowTexts(world)[1]).toContain(name);
	await expect.element(world.screen.getByRole('button', { name: label ?? '' })).toHaveFocus();
});
