import { After, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExerciseDialog from './ExerciseDialog.svelte';
import type { MuscleKey } from './muscles.js';

interface World {
	screen: RenderResult<typeof ExerciseDialog>;
	subheaderColour: string;
	muscleSheetDialog?: RenderResult<typeof ExerciseDialog>;
}

const SHEETS = { primary: 'Primary muscle', secondary: 'Secondary muscles' } as const;
type Which = keyof typeof SHEETS;

const sheet = (world: World, which: Which) =>
	world.screen.getByRole('dialog', { name: SHEETS[which], exact: true });
const pickRow = (world: World, which: Which) =>
	world.screen.getByRole('button', {
		name: new RegExp(`^${which === 'primary' ? 'Primary' : 'Secondary'} muscle`)
	});
const radio = (world: World, name: string) =>
	sheet(world, 'primary').getByRole('radio', { name, exact: true });
const checkbox = (world: World, name: string) =>
	sheet(world, 'secondary').getByRole('checkbox', { name, exact: true });
const choices = (world: World, which: Which) =>
	sheet(world, which).getByRole(which === 'primary' ? 'radiogroup' : 'group', {
		name: SHEETS[which]
	});
const subheader = (world: World, which: Which) =>
	choices(world, which).element().querySelector('[aria-hidden="true"]')!;
const colourOf = (element: Element) => getComputedStyle(element).color;

async function openSheet(world: World, which: Which) {
	await pickRow(world, which).click();
	await expect.element(sheet(world, which)).toBeVisible();
}

async function closed(world: World, which: Which) {
	await expect.element(sheet(world, which)).not.toBeInTheDocument();
}

let edits = 0;

async function edit(world: World, name: string, primaryMuscle?: MuscleKey) {
	world.screen = await render(ExerciseDialog, {
		editing: {
			id: `muscle-sheet-${++edits}`,
			name,
			primaryMuscle,
			secondaryMuscles: [],
			timed: false,
			archived: false
		},
		exercises: [],
		onsave: vi.fn(() => Promise.resolve(undefined))
	});
	world.muscleSheetDialog = world.screen;
}

After(async (world: World) => {
	if (!world.muscleSheetDialog) return;
	await world.muscleSheetDialog.unmount();
	await new Promise((resolve) => setTimeout(resolve));
});

Given(
	'the Owner edits {string}, whose primary Muscle is {string}',
	(world: World, name: string, muscle: string) =>
		edit(world, name, muscle.toLowerCase() as MuscleKey)
);

Given('the Owner edits {string}, which has no primary Muscle yet', (world: World, name: string) =>
	edit(world, name)
);

Given(
	'the Owner opens the primary Muscle sheet, where no Muscle is picked',
	async (world: World) => {
		await openSheet(world, 'primary');
		expect(choices(world, 'primary').getByRole('radio', { checked: true }).elements()).toHaveLength(
			0
		);
	}
);

When('the Owner opens the primary Muscle sheet', (world: World) => openSheet(world, 'primary'));

When('the Owner opens the secondary Muscle sheet', (world: World) => openSheet(world, 'secondary'));

When('the Owner taps {string} in the primary Muscle sheet', async (world: World, name: string) => {
	await radio(world, name).click();
});

Given('the Owner picked {string} as the primary Muscle', async (world: World, name: string) => {
	await openSheet(world, 'primary');
	await radio(world, name).click();
	await closed(world, 'primary');
});

Given(
	'the Owner opens the primary Muscle sheet with the focus on {string}',
	async (world: World, name: string) => {
		await openSheet(world, 'primary');
		radio(world, name).element().focus();
		await expect.element(radio(world, name)).toHaveFocus();
	}
);

When('the Owner presses the Down arrow', () => userEvent.keyboard('{ArrowDown}'));
When('the Owner presses Space', () => userEvent.keyboard(' '));
When('the Owner presses Esc', () => userEvent.keyboard('{Escape}'));

Then('the primary Muscle sheet is closed', (world: World) => closed(world, 'primary'));
Then('the secondary Muscle sheet is closed', (world: World) => closed(world, 'secondary'));

Then('the primary Muscle is {string}', async (world: World, name: string) => {
	await expect.poll(() => pickRow(world, 'primary').element().textContent).toContain(name);
});

Then(
	'the primary Muscle sheet opens again with {string} picked',
	async (world: World, name: string) => {
		await openSheet(world, 'primary');
		await expect
			.element(choices(world, 'primary').getByRole('radio', { checked: true }))
			.toHaveAccessibleName(name);
	}
);

Then(
	'the primary Muscle sheet is open with {string} picked',
	async (world: World, name: string) => {
		await expect
			.element(choices(world, 'primary').getByRole('radio', { checked: true }))
			.toHaveAccessibleName(name);
		await expect.element(sheet(world, 'primary')).toBeVisible();
	}
);

When('the Owner ticks {string} and {string}', async (world: World, ...names: string[]) => {
	for (const name of names) await checkbox(world, name).click();
});

Then('{int} secondary Muscles are ticked', async (world: World, count: number) => {
	await expect
		.poll(() => choices(world, 'secondary').getByRole('checkbox', { checked: true }).elements())
		.toHaveLength(count);
});

Then("{string} can't be ticked", async (world: World, name: string) => {
	await expect.element(checkbox(world, name)).toBeDisabled();
});

Then('the secondary Muscle sheet is open', async (world: World) => {
	await expect.element(sheet(world, 'secondary')).toBeVisible();
});

const rowOf = (world: World, name: string) => checkbox(world, name).element().closest('label')!;

Then('{string} is shown at 38% opacity', async (world: World, name: string) => {
	await expect.element(checkbox(world, name)).toBeDisabled();
	expect(getComputedStyle(rowOf(world, name).querySelector('span')!).opacity).toBe('0.38');
});

Then(
	'the group subheaders have a colour of their own, not that of {string} or {string}',
	(world: World, enabled: string, disabled: string) => {
		world.subheaderColour = colourOf(subheader(world, 'secondary'));
		expect(world.subheaderColour).not.toBe(colourOf(rowOf(world, enabled)));
		expect(world.subheaderColour).not.toBe(colourOf(rowOf(world, disabled)));
	}
);

Then(
	'the group subheaders have the same colour in the primary Muscle sheet',
	async (world: World) => {
		await userEvent.keyboard('{Escape}');
		await closed(world, 'secondary');
		await openSheet(world, 'primary');
		expect(colourOf(subheader(world, 'primary'))).toBe(world.subheaderColour);
	}
);

Then(
	'a divider is above each Muscle that follows another Muscle, and nowhere else',
	(world: World) => {
		const items = [...choices(world, 'primary').element().children].map((item) => ({
			subheader: item.getAttribute('aria-hidden') === 'true',
			top: parseFloat(getComputedStyle(item).borderTopWidth),
			bottom: parseFloat(getComputedStyle(item).borderBottomWidth)
		}));
		expect(items.length).toBeGreaterThan(20);
		items.forEach((item, i) => {
			const previous = items[i - 1];
			expect(item.bottom, `item ${i}`).toBe(0);
			expect(item.top, `item ${i}`).toBe(
				!item.subheader && previous && !previous.subheader ? 1 : 0
			);
		});
	}
);

Given('the Owner presses Tab {int} times', async (_world: World, times: number) => {
	for (let i = 0; i < times; i++) await userEvent.keyboard('{Tab}');
});

Given('the focus is still in the secondary Muscle sheet', (world: World) => {
	expect(sheet(world, 'secondary').element().contains(document.activeElement)).toBe(true);
});

Then(
	'the {string} dialog is open, with the focus on Secondary muscle\\(s)',
	async (world: World, name: string) => {
		await expect.element(world.screen.getByRole('dialog', { name, exact: true })).toBeVisible();
		await expect.element(pickRow(world, 'secondary')).toHaveFocus();
	}
);
