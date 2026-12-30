import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	checkbox,
	choices,
	closed,
	doneButton,
	edit,
	expectPickedInView,
	openSheet,
	pickPrimaryAtOnce,
	pickRow,
	radio,
	sheet,
	type MuscleSheetWorld as World
} from '../testing/muscle-sheet-screen.js';
import type { MuscleKey } from './muscles.js';

Given(
	'the Owner edits {string}, whose primary Muscle is {string}',
	(world: World, name: string, muscle: string) =>
		edit(world, name, muscle.toLowerCase() as MuscleKey)
);

Given('the Owner edits {string}, which has no primary Muscle yet', (world: World, name: string) =>
	edit(world, name)
);

When('the Owner opens the primary Muscle sheet', (world: World) => openSheet(world, 'primary'));

When('the Owner opens the secondary Muscle sheet', (world: World) => openSheet(world, 'secondary'));

When('the Owner taps Done in the primary Muscle sheet', async (world: World) => {
	await sheet(world, 'primary').getByRole('button', { name: 'Done', exact: true }).click();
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

Then('the secondary Muscles are {string}', async (world: World, text: string) => {
	await expect.poll(() => pickRow(world, 'secondary').element().textContent).toContain(text);
});

Then('the primary Muscle sheet is open with {string} picked', expectStillChoosingPrimary);

const TAB_STOPS = 'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface TabWorld extends World {
	firstStop: Element | null;
}

Given(
	'the Owner presses Tab through every control of the secondary Muscle sheet and once more',
	async (world: TabWorld) => {
		const stops = sheet(world, 'secondary').element().querySelectorAll(TAB_STOPS).length;
		await userEvent.keyboard('{Tab}');
		world.firstStop = document.activeElement;
		await userEvent.keyboard('{Tab}'.repeat(stops));
	}
);

Given('the focus wrapped to the first control of the secondary Muscle sheet', (world: TabWorld) => {
	expect(sheet(world, 'secondary').element().contains(world.firstStop)).toBe(true);
	expect(document.activeElement).toBe(world.firstStop);
});

Then(
	'the {string} dialog is open, with the focus on Secondary Muscles',
	async (world: World, name: string) => {
		await expect.element(world.screen.getByRole('dialog', { name, exact: true })).toBeVisible();
		await expect.element(pickRow(world, 'secondary')).toHaveFocus();
	}
);

Then('the sheet header is {string}', async (world: World, header: string) => {
	const open = world.screen.getByRole('dialog', { name: /^(Primary|Secondary) Muscles?$/ });
	await expect.element(open).toBeVisible();
	await expect.element(open.getByText(header, { exact: true })).toBeVisible();
});

interface TrapWorld extends World {
	outside: number;
}

When(
	'the Owner presses Tab {int} times and Shift+Tab {int} times',
	async (world: TrapWorld, forward: number, back: number) => {
		const box = sheet(world, 'primary').element();
		world.outside = 0;
		const keys: string[] = [
			...Array<string>(forward).fill('{Tab}'),
			...Array<string>(back).fill('{Shift>}{Tab}{/Shift}')
		];
		for (const key of keys) {
			await userEvent.keyboard(key);
			if (!box.contains(document.activeElement)) world.outside++;
		}
	}
);

Then('the focus stayed in the primary Muscle sheet at each press', (world: TrapWorld) => {
	expect(world.outside).toBe(0);
});

Then("the Name field behind the sheet can't take the focus", (world: World) => {
	const name = world.screen.getByRole('textbox', { name: /^Name/, includeHidden: true });
	name.element().focus();
	expect(document.activeElement).not.toBe(name.element());
});

Then('the focus is back on the primary Muscle row', async (world: World) => {
	await expect.element(pickRow(world, 'primary')).toHaveFocus();
});

Then(
	'the Muscle buttons are named {string} and {string}',
	async (world: World, primary: string, secondary: string) => {
		await expect.element(pickRow(world, 'primary')).toHaveAccessibleName(primary);
		await expect.element(pickRow(world, 'secondary')).toHaveAccessibleName(secondary);
	}
);

Given(
	'the Owner opens the primary Muscle sheet with the focus on its drag handle',
	async (world: World) => {
		await openSheet(world, 'primary');
		const handle = sheet(world, 'primary').getByRole('button', { name: /sheet$/ });
		handle.element().focus();
		await expect.element(handle).toHaveFocus();
	}
);

When('the Owner presses Shift+Tab', () => userEvent.keyboard('{Shift>}{Tab}{/Shift}'));

Then('the primary Muscle {string} has the focus', async (world: World, name: string) => {
	await expect.element(radio(world, name)).toHaveFocus();
});

Given('the Owner picked {string} as the primary Muscle', pickPrimaryAtOnce);

Given('the Owner is choosing the primary Muscle, with none picked', async (world: World) => {
	await openSheet(world, 'primary');
	expect(choices(world, 'primary').getByRole('radio', { checked: true }).elements()).toHaveLength(
		0
	);
});

Given('the Owner is choosing the primary Muscle', (world: World) => openSheet(world, 'primary'));

Given('the Owner is choosing the secondary Muscles', (world: World) =>
	openSheet(world, 'secondary')
);

When('the Owner starts choosing the primary Muscle', (world: World) => openSheet(world, 'primary'));

async function pickFromPrimary(world: World, name: string) {
	await radio(world, name).click();
}

async function pickFromSecondary(world: World, ...names: string[]) {
	for (const name of names) await checkbox(world, name).click();
}

When('the Owner picks {string} from the primary Muscles', pickFromPrimary);
Given('the Owner picked {string} without confirming it', pickFromPrimary);

When(
	'the Owner picks {string} and {string} from the secondary Muscles',
	(world: World, first: string, second: string) => pickFromSecondary(world, first, second)
);
Given(
	'the Owner picked {string} and {string} without confirming them',
	(world: World, first: string, second: string) => pickFromSecondary(world, first, second)
);

When('the Owner confirms the primary Muscle', async (world: World) => {
	await doneButton(world, 'primary').click();
});

When('the Owner confirms the secondary Muscles', async (world: World) => {
	await doneButton(world, 'secondary').click();
});

When('the Owner cancels the choice', () => userEvent.keyboard('{Escape}'));

Then('the Owner is done choosing the primary Muscle', (world: World) => closed(world, 'primary'));
Then('the Owner is done choosing the secondary Muscles', (world: World) =>
	closed(world, 'secondary')
);

async function expectStillChoosingPrimary(world: World, name: string) {
	await expect
		.element(choices(world, 'primary').getByRole('radio', { checked: true }))
		.toHaveAccessibleName(name);
	await expect.element(sheet(world, 'primary')).toBeVisible();
}

Then(
	'the Owner is still choosing the primary Muscle, with {string} picked',
	expectStillChoosingPrimary
);

Then('the Owner is still choosing the secondary Muscles', async (world: World) => {
	await expect.element(sheet(world, 'secondary')).toBeVisible();
});

Then(
	'choosing the primary Muscle again starts with {string} picked',
	async (world: World, name: string) => {
		await openSheet(world, 'primary');
		await expect
			.element(choices(world, 'primary').getByRole('radio', { checked: true }))
			.toHaveAccessibleName(name);
	}
);

Then('{int} secondary Muscles are picked', async (world: World, count: number) => {
	await expect
		.poll(() => choices(world, 'secondary').getByRole('checkbox', { checked: true }).elements())
		.toHaveLength(count);
});

Then("{string} can't be picked as a secondary Muscle", async (world: World, name: string) => {
	await expect.element(checkbox(world, name)).toBeDisabled();
});

Then('the Owner sees {string} picked', expectPickedInView);
