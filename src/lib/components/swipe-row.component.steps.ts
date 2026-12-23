import { After, Given, Then, When } from 'quickpickle';
import { entryUrl } from '#lib/testing/fake-router.svelte.js';
import { createRawSnippet } from 'svelte';
import { expect, vi, type Mock } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import SwipeRow from './SwipeRow.svelte';
import { nextFrame } from '#lib/testing/measure.js';

interface World {
	row: RenderResult<typeof SwipeRow>;
	run: Mock<() => Promise<boolean>>;
	followed: Mock<() => void>;
	action: string;
	name: string;
	colours: string[];
	transforms: string[];
	offWhenRun?: number;
	motionOn?: boolean;
	second: RenderResult<typeof SwipeRow>;
	secondFollowed: Mock<(event: Event) => void>;
	secondName: string;
	secondRun: Mock<() => Promise<boolean>>;
}

After(async (world: World) => {
	if (world.motionOn) await commands.emulateMotion('reduce');
});

const link = (world: World) => world.row.getByRole('link', { name: world.name, exact: true });
const front = (world: World) =>
	link(world).element().closest<HTMLElement>('[role="presentation"]')!;
const actionButton = (world: World) =>
	world.row.getByRole('button', {
		name: `${world.action} ${world.name}`,
		exact: true,
		includeHidden: true
	});
const actionArea = (world: World) => actionButton(world).element().parentElement!;
const rowWidth = (world: World) => front(world).getBoundingClientRect().width;

async function renderRow(world: World, name: string, action: string) {
	world.action = action;
	world.name = name;
	world.run = vi.fn(() => Promise.resolve(true));
	world.followed = vi.fn();
	world.row = await render(SwipeRow, {
		label: action,
		name,
		icon: { d: 'M4 7h16' },
		danger: true,
		run: world.run,
		children: createRawSnippet(() => ({ render: () => `<a href="#row-opened">${name}</a>` }))
	});
	link(world).element().addEventListener('click', world.followed);
}

function pointer(target: Element, type: string, x: number, y: number) {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			composed: true,
			pointerId: 1,
			pointerType: 'mouse',
			isPrimary: true,
			button: 0,
			buttons: type === 'pointerup' ? 0 : 1,
			clientX: x,
			clientY: y
		})
	);
}

async function drag(
	world: World,
	path: [number, number][],
	during?: (leg: number) => Promise<void>
) {
	const box = front(world).getBoundingClientRect();
	const x = box.right - 100;
	const y = box.top + box.height / 2;
	pointer(link(world).element(), 'pointerdown', x, y);
	let at: [number, number] = [0, 0];
	for (const [leg, [dx, dy]] of path.entries()) {
		for (let step = 1; step <= 8; step++) {
			const px = at[0] + ((dx - at[0]) * step) / 8;
			const py = at[1] + ((dy - at[1]) * step) / 8;
			pointer(front(world), 'pointermove', x + px, y + py);
		}
		at = [dx, dy];
		await nextFrame();
		await during?.(leg);
	}
	pointer(front(world), 'pointerup', x + at[0], y + at[1]);
	front(world).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
	await nextFrame();
}

Given(
	'a row {string} with the dangerous action {string}',
	async (world: World, name: string, action: string) => {
		await renderRow(world, name, action);
	}
);

Given(
	'a row {string} with the dangerous action {string}, with motion on',
	async (world: World, name: string, action: string) => {
		world.motionOn = true;
		await commands.emulateMotion('no-preference');
		await renderRow(world, name, action);
		world.run.mockImplementation(() => {
			const row = front(world).parentElement!.getBoundingClientRect();
			world.offWhenRun = row.left - front(world).getBoundingClientRect().right;
			return Promise.resolve(true);
		});
	}
);

Given(
	'a row {string} with the dangerous action {string}, swiped open',
	async (world: World, name: string, action: string) => {
		await renderRow(world, name, action);
		await drag(world, [[-70, 0]]);
		await expect.element(actionButton(world)).toHaveAttribute('aria-hidden', 'false');
	}
);

When(
	'the Owner swipes the row {int}% of its width to the left',
	async (world: World, share: number) => {
		await drag(world, [[-Math.ceil((rowWidth(world) * share) / 100), 0]]);
	}
);

When('the Owner swipes the row {int} px to the left', async (world: World, px: number) => {
	await drag(world, [[-px, 0]]);
});

When('the Owner presses the row for {int} ms and lets go', async (world: World, ms: number) => {
	const box = link(world).element().getBoundingClientRect();
	const [x, y] = [box.left + 10, box.top + box.height / 2];
	pointer(link(world).element(), 'pointerdown', x, y);
	await new Promise((resolve) => setTimeout(resolve, ms));
	pointer(link(world).element(), 'pointerup', x, y);
	link(world)
		.element()
		.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
	await nextFrame();
});

When('the Owner taps the row', async (world: World) => {
	await userEvent.click(link(world));
});

When(
	'the Owner drags the row {int} px, then {int}% of its width, then back to {int} px before letting go',
	async (world: World, first: number, share: number, last: number) => {
		world.colours = [];
		const far = -Math.ceil((rowWidth(world) * share) / 100);
		await drag(
			world,
			[
				[-first, 0],
				[far, 0],
				[-last, 0]
			],
			async (leg) => {
				if (leg > 1) return;
				await Promise.all(
					actionArea(world)
						.getAnimations()
						.map((change) => change.finished)
				);
				world.colours.push(getComputedStyle(actionArea(world)).backgroundColor);
			}
		);
	}
);

When(
	'the Owner drags the row {int} px to the left and {int} px down',
	async (world: World, left: number, down: number) => {
		world.transforms = [];
		await drag(world, [[-left, down]], () => {
			world.transforms.push(getComputedStyle(front(world)).transform);
			return Promise.resolve();
		});
		world.transforms.push(getComputedStyle(front(world)).transform);
	}
);

Then('the action ran once', async (world: World) => {
	await vi.waitFor(() => expect(world.run).toHaveBeenCalledOnce());
});

Then('the action has not run', async (world: World) => {
	await nextFrame();
	expect(world.run).not.toHaveBeenCalled();
});

Then('the row is open on {string}', async (world: World, action: string) => {
	const button = world.row.getByRole('button', { name: `${action} ${world.name}`, exact: true });
	await expect.element(button).toBeVisible();
	await vi.waitFor(() => expect(getComputedStyle(front(world)).transform).toMatch(/matrix/));
	const shift = () => -new DOMMatrix(getComputedStyle(front(world)).transform).m41;
	const open = shift();
	const box = button.element().getBoundingClientRect();
	const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
	pointer(button.element(), 'pointerdown', x, y);
	for (let step = 1; step <= 8; step++) pointer(button.element(), 'pointermove', x - step * 4, y);
	await nextFrame();
	const moved = shift();
	await new Promise((resolve) => setTimeout(resolve, 150));
	pointer(button.element(), 'pointerup', x - 32, y);
	expect(moved).toBeGreaterThan(open + 16);
	await vi.waitFor(() => expect(shift()).toBe(open));
});

Then('the row never moved', (world: World) => {
	expect(world.transforms).toEqual(['none', 'none']);
});

Then('the row is closed', async (world: World) => {
	await vi.waitFor(() => expect(getComputedStyle(front(world)).transform).toBe('none'));
	await expect.element(actionButton(world)).toHaveAttribute('aria-hidden', 'true');
});

Then(
	'the action area was faint at {int} px and {string} at {int}% of the width',
	(world: World, _px: number, colour: string) => {
		expect(world.colours[1]).toBe(colour);
		expect(world.colours[0]).not.toBe(colour);
	}
);

Then("the row's link did not open", (world: World) => {
	expect(world.followed).not.toHaveBeenCalled();
	expect(entryUrl().hash).not.toBe('#row-opened');
});

Then('the row had slid fully off when the action ran', (world: World) => {
	expect(world.offWhenRun).toBeGreaterThanOrEqual(-1);
});

const secondLink = (world: World) =>
	world.second.getByRole('link', { name: world.secondName, exact: true });

Given('a second row {string}', async (world: World, name: string) => {
	world.secondName = name;
	world.secondFollowed = vi.fn((event: Event) => event.preventDefault());
	world.second = await render(SwipeRow, {
		label: 'Delete',
		name,
		icon: { d: 'M4 7h16' },
		danger: true,
		run: (world.secondRun = vi.fn(() => Promise.resolve(true))),
		children: createRawSnippet(() => ({ render: () => `<a href="#second-opened">${name}</a>` }))
	});
	secondLink(world).element().addEventListener('click', world.secondFollowed);
});

When('the list scrolls', async () => {
	document.dispatchEvent(new Event('scroll'));
	await nextFrame();
});

When('the Owner taps the second row', async (world: World) => {
	await userEvent.click(secondLink(world));
	await nextFrame();
});

When('the second row is removed', async (world: World) => {
	await world.second.unmount();
	await nextFrame();
});

Then('the second row did not open', (world: World) => {
	expect(world.secondFollowed).not.toHaveBeenCalled();
});

When(
	'the Owner swipes the second row {int} px to the left by touch',
	async (world: World, px: number) => {
		const target = secondLink(world).element();
		const box = target.getBoundingClientRect();
		const y = box.top + box.height / 2;
		const at = (type: string, x: number) =>
			target.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					pointerId: 1,
					pointerType: 'touch',
					button: 0,
					buttons: type === 'pointerup' ? 0 : 1,
					clientX: x,
					clientY: y
				})
			);
		const start = box.right - 40;
		at('pointerdown', start);
		for (let step = 1; step <= 8; step++) at('pointermove', start - (px * step) / 8);
		at('pointerup', start - px);
		await nextFrame();
		await expect
			.element(
				world.second.getByRole('button', { name: `Delete ${world.secondName}`, exact: true })
			)
			.toBeVisible();
	}
);

When("the Owner taps the second row's action", async (world: World) => {
	await userEvent.click(
		world.second.getByRole('button', { name: `Delete ${world.secondName}`, exact: true })
	);
	await nextFrame();
});

Then("the second row's action ran once", async (world: World) => {
	await vi.waitFor(() => expect(world.secondRun).toHaveBeenCalledOnce());
});

When('the Owner flings the row {int} px to the left', async (world: World, px: number) => {
	await drag(world, [[-px, 0]]);
});
