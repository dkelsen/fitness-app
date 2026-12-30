import { Given, Then, When } from 'quickpickle';
import { entryUrl } from '#lib/testing/fake-router.svelte.js';
import { createRawSnippet } from 'svelte';
import { expect, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import SwipeRow from './SwipeRow.svelte';
import { nextFrame } from '#lib/testing/measure.js';
import {
	actionButton,
	drag,
	dragOutAndBack,
	front,
	link,
	pointer,
	renderRow,
	swipeByShare,
	type World
} from '#lib/testing/swipe-row-screen.js';

Given(
	'a row {string} with the dangerous action {string}',
	async (world: World, name: string, action: string) => {
		await renderRow(world, name, action);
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

When('the Owner swipes the row {int}% of its width to the left', swipeByShare);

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
	dragOutAndBack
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
	await commands.touchDown(button.selector);
	await commands.touchMoveBy(-32, 0);
	await nextFrame();
	const moved = shift();
	await new Promise((resolve) => setTimeout(resolve, 150));
	await commands.touchUp();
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

Then("the row's link did not open", (world: World) => {
	expect(world.followed).not.toHaveBeenCalled();
	expect(entryUrl().hash).not.toBe('#row-opened');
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
