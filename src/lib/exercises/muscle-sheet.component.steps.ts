import { Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExerciseDialog from './ExerciseDialog.svelte';
import type { MuscleKey } from './muscles.js';
import { colorOf } from '#lib/testing/measure.js';
import { expectStateLayer, holdPress } from '#lib/testing/press.js';

interface World {
	screen: RenderResult<typeof ExerciseDialog>;
	subheaderColor: string;
	frames: Frame[];
}

interface Frame {
	fromMiddle: Record<string, number>;
	rowHeight: number;
	atEnd: boolean;
	inSheet: Record<string, number>;
	sheetHeight: number;
}

const SHEETS = { primary: 'Primary Muscle', secondary: 'Secondary Muscles' } as const;
type Which = keyof typeof SHEETS;

const sheet = (world: World, which: Which) =>
	world.screen.getByRole('dialog', { name: SHEETS[which], exact: true });
const pickRow = (world: World, which: Which) =>
	world.screen.getByRole('button', {
		name: new RegExp(`^${which === 'primary' ? 'Primary' : 'Secondary'} Muscle`)
	});
const radio = (world: World, name: string) =>
	sheet(world, 'primary').getByRole('radio', { name, exact: true });
const checkbox = (world: World, name: string) =>
	sheet(world, 'secondary').getByRole('checkbox', { name, exact: true });
const doneButton = (world: World, which: Which) =>
	sheet(world, which).getByRole('button', { name: 'Done', exact: true });
const choices = (world: World, which: Which) =>
	sheet(world, which).getByRole(which === 'primary' ? 'radiogroup' : 'group', {
		name: SHEETS[which]
	});
const subheader = (world: World, which: Which) =>
	choices(world, which).element().querySelector('[aria-hidden="true"]')!;

async function openSheet(world: World, which: Which) {
	await pickRow(world, which).click();
	await expect.element(sheet(world, which)).toBeVisible();
}

async function closed(world: World, which: Which) {
	await expect.element(sheet(world, which)).not.toBeInTheDocument();
}

async function edit(
	world: World,
	name: string,
	primaryMuscle?: MuscleKey,
	secondaryMuscles: MuscleKey[] = []
) {
	world.screen = await render(ExerciseDialog, {
		editing: {
			id: 'muscle-sheet',
			name,
			primaryMuscle,
			secondaryMuscles,
			timed: false,
			archived: false,
			note: ''
		},
		exercises: [],
		onsave: vi.fn(() => Promise.resolve(undefined))
	});
}

Given(
	'the Owner edits {string}, whose primary Muscle is {string}',
	(world: World, name: string, muscle: string) =>
		edit(world, name, muscle.toLowerCase() as MuscleKey)
);

Given(
	'the Owner edits {string}, whose primary Muscle is {string} and secondary Muscles are {string} and {string}',
	(world: World, name: string, primary: string, ...secondary: string[]) =>
		edit(
			world,
			name,
			primary.toLowerCase() as MuscleKey,
			secondary.map((muscle) => muscle.toLowerCase() as MuscleKey)
		)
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

When('the Owner taps Done in the primary Muscle sheet', async (world: World) => {
	await sheet(world, 'primary').getByRole('button', { name: 'Done', exact: true }).click();
});

When('the Owner taps Done in the secondary Muscle sheet', async (world: World) => {
	await sheet(world, 'secondary').getByRole('button', { name: 'Done', exact: true }).click();
});

const clickWithoutWaitingForMotion = (target: Element) =>
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

Given('the Owner picked {string} as the primary Muscle', async (world: World, name: string) => {
	clickWithoutWaitingForMotion(pickRow(world, 'primary').element());
	await expect.element(radio(world, name)).toBeInTheDocument();
	clickWithoutWaitingForMotion(radio(world, name).element());
	await expect.element(radio(world, name)).toBeChecked();
	clickWithoutWaitingForMotion(doneButton(world, 'primary').element());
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

Then('the secondary Muscles are {string}', async (world: World, text: string) => {
	await expect.poll(() => pickRow(world, 'secondary').element().textContent).toContain(text);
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
	'the group subheaders have a color of their own, not that of {string} or {string}',
	(world: World, enabled: string, disabled: string) => {
		world.subheaderColor = colorOf(subheader(world, 'secondary'));
		expect(world.subheaderColor).not.toBe(colorOf(rowOf(world, enabled)));
		expect(world.subheaderColor).not.toBe(colorOf(rowOf(world, disabled)));
	}
);

Then(
	'the group subheaders have the same color in the primary Muscle sheet',
	async (world: World) => {
		await userEvent.keyboard('{Escape}');
		await closed(world, 'secondary');
		await openSheet(world, 'primary');
		expect(colorOf(subheader(world, 'primary'))).toBe(world.subheaderColor);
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

Then(
	'{string} is picked and in view in the primary Muscle sheet',
	async (world: World, name: string) => {
		await expect.element(radio(world, name)).toBeChecked();
		await expect
			.poll(() => {
				const frame = sheet(world, 'primary').element().getBoundingClientRect();
				const row = radio(world, name).element().closest('label')!.getBoundingClientRect();
				return row.top >= frame.top && row.bottom <= Math.min(frame.bottom, innerHeight);
			})
			.toBe(true);
	}
);

Then(
	'{string} is in the middle of the Muscle list, with the rows above and below it in view',
	async (world: World, name: string) => {
		const list = choices(world, 'primary').element();
		const row = radio(world, name).element().closest('label')!;
		const middleOffset = () => {
			const scroller = list.parentElement!.getBoundingClientRect();
			const top = list.previousElementSibling!.getBoundingClientRect().bottom;
			const bottom = Math.min(scroller.bottom, innerHeight);
			const box = row.getBoundingClientRect();
			return Math.abs(box.top + box.height / 2 - (top + bottom) / 2);
		};
		await expect.poll(middleOffset).toBeLessThanOrEqual(row.getBoundingClientRect().height / 2);
	}
);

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

const afterPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function frameOf(world: World, which: Which): Frame {
	const list = choices(world, which).element();
	const scroller = list.parentElement!;
	const box = scroller.getBoundingClientRect();
	const top = list.previousElementSibling!.getBoundingClientRect().bottom;
	const middle = (top + box.bottom) / 2;
	const sheetBox = sheet(world, which).element().getBoundingClientRect();
	const fromMiddle: Record<string, number> = {};
	const inSheet: Record<string, number> = {};
	let rowHeight = 0;
	for (const row of list.querySelectorAll('label')) {
		const rect = row.getBoundingClientRect();
		fromMiddle[row.textContent.trim()] = Math.abs(rect.top + rect.height / 2 - middle);
		inSheet[row.textContent.trim()] = rect.top - sheetBox.top;
		rowHeight = rect.height;
	}
	const atEnd = scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 1;
	return { fromMiddle, rowHeight, atEnd, inSheet, sheetHeight: sheetBox.height };
}

When(
	/^the Owner opens the (primary|secondary) Muscle sheet and watches each frame until the sheet stops$/,
	async (world: World, which: Which) => {
		pickRow(world, which)
			.element()
			.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		while (!sheet(world, which).query()) await afterPaint();
		world.frames = [];
		const start = performance.now();
		const moving = () => sheet(world, which).element().getAnimations({ subtree: true }).length > 0;
		while (
			performance.now() - start < 1000 ||
			(performance.now() - start < 2000 && (moving() || world.frames.length <= 10))
		) {
			world.frames.push(frameOf(world, which));
			await afterPaint();
		}
	}
);

Then(
	'{string} was in the middle of the Muscle list, or the list was scrolled to its end, in each frame of the slide',
	(world: World, name: string) => {
		expect(world.frames.length).toBeGreaterThan(10);
		for (const frame of world.frames) {
			if (frame.atEnd) continue;
			expect(frame.fromMiddle[name]).toBeLessThanOrEqual(frame.rowHeight / 2);
		}
	}
);

Then(
	'{string} stayed at one place inside the sheet, and the sheet kept one height, in each frame of the slide',
	(world: World, name: string) => {
		expect(world.frames.length).toBeGreaterThan(10);
		const [first] = world.frames;
		for (const frame of world.frames) {
			expect(Math.abs(frame.inSheet[name] - first.inSheet[name])).toBeLessThanOrEqual(1);
			expect(Math.abs(frame.sheetHeight - first.sheetHeight)).toBeLessThanOrEqual(1);
		}
	}
);

Then(
	/^the (primary|secondary) Muscle sheet can't scroll sideways, and its Done button ends at the list's right edge with equal padding on each side$/,
	(world: World, which: Which) => {
		const list = choices(world, which).element();
		const scroller = list.parentElement!;
		expect(scroller.scrollWidth).toBe(scroller.clientWidth);
		const done = doneButton(world, which).element();
		expect(
			Math.abs(done.getBoundingClientRect().right - list.getBoundingClientRect().right)
		).toBeLessThanOrEqual(1);
		const style = getComputedStyle(done);
		expect(parseFloat(style.paddingLeft)).toBeGreaterThan(0);
		expect(style.paddingRight).toBe(style.paddingLeft);
	}
);

When(
	'the Owner holds a press on Done in the primary Muscle sheet',
	(world: World & { press: Promise<void> }) => {
		world.press = holdPress(doneButton(world, 'primary'));
	}
);

Then(
	'Done shows a state layer of its text colour at 10% while it is pressed',
	async (world: World & { press: Promise<void> }) => {
		await expectStateLayer(doneButton(world, 'primary').element(), world.press);
	}
);

Then(
	"the focus ring of {string} lies inside the left and right edges of the sheet's scroll box",
	async (world: World, name: string) => {
		const input = radio(world, name);
		await expect.element(input).toHaveFocus();
		const scroller = choices(world, 'primary').element().parentElement!;
		const box = scroller.getBoundingClientRect();
		const ringed = [input.element(), input.element().closest('label')!].filter(
			(element) => getComputedStyle(element).outlineStyle !== 'none'
		);
		expect(ringed.length).toBeGreaterThan(0);
		for (const element of ringed) {
			const style = getComputedStyle(element);
			const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
			const rect = element.getBoundingClientRect();
			expect(rect.left - reach).toBeGreaterThanOrEqual(box.left + scroller.clientLeft);
			expect(rect.right + reach).toBeLessThanOrEqual(
				box.left + scroller.clientLeft + scroller.clientWidth
			);
		}
	}
);
