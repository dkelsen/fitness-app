import { Given, Then, When } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import SwipeRow from './SwipeRow.svelte';

interface World {
	screen: RenderResult<typeof SwipeRow>;
	taps: number;
	name: string;
	runs: number;
	left: number;
}

Given('a swipeable row {string}', async (world: World, name: string) => {
	world.taps = 0;
	world.name = name;
	world.runs = 0;
	world.screen = await render(SwipeRow, {
		label: 'Delete',
		name,
		icon: { d: 'M6 6l12 12' },
		danger: true,
		run: () => {
			world.runs++;
			return Promise.resolve(true);
		},
		children: createRawSnippet(() => ({
			render: () => `<button style="display:block;width:100%;height:56px">${name}</button>`
		}))
	});
	const row = world.screen.getByRole('button', { name, exact: true }).element();
	world.left = row.getBoundingClientRect().left;
	row.addEventListener('click', () => {
		world.taps++;
	});
});

When(
	'the Owner drags the row {int} px to the left by touch and lets go',
	async (world: World, distance: number) => {
		const front = world.screen.container.querySelector<HTMLElement>('.front')!;
		const box = front.getBoundingClientRect();
		const y = box.top + box.height / 2;
		const at = (type: string, x: number) =>
			front.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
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
		for (let step = 1; step <= 10; step++) at('pointermove', start - (distance * step) / 10);
		at('pointerup', start - distance);
		await new Promise(requestAnimationFrame);
	}
);

When('the Owner taps the button in the row', async (world: World) => {
	await world.screen.getByRole('button', { name: world.name, exact: true }).click();
});

Then("the row's tap ran once", (world: World) => {
	expect(world.taps).toBe(1);
});

Then('the row shows the button {string}', async (world: World, name: string) => {
	await expect.element(world.screen.getByRole('button', { name, exact: true })).toBeVisible();
});

Then("the row's action ran", (world: World) => {
	expect(world.runs).toBe(1);
});

Then('the row comes back to its place', async (world: World) => {
	const row = world.screen.getByRole('button', { name: world.name, exact: true }).element();
	await expect
		.poll(() => row.getBoundingClientRect().left, { timeout: 2000 })
		.toBeCloseTo(world.left, 0);
});
