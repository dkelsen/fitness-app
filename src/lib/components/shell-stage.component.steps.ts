import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { twoFrames } from '#lib/testing/measure.js';
import {
	closeSearch,
	expectBeforeFabInFocusOrder,
	saySettled,
	sayWithUndo,
	stage,
	status,
	type World
} from '#lib/testing/shell-stage-screen.js';

export type { World };

Given('the Owner searches on a page with a FAB', (world: World) => stage(world, true));
Given('a page with a FAB', (world: World) => stage(world, false));

When('a snackbar says {string} with Undo', saySettled);

When(
	'a snackbar says {string} with Undo, and {int} ms later the Owner taps "Undo" with a finger',
	async (world: World, text: string, ms: number) => {
		sayWithUndo(world, text);
		await new Promise((resolve) => setTimeout(resolve, ms));
		await commands.tap(page.getByRole('button', { name: 'Undo', exact: true }).selector);
		await twoFrames();
	}
);

When('the Owner closes search', closeSearch);

Then('the snackbar comes before the FAB in focus order', () => {
	expectBeforeFabInFocusOrder();
});

When('the Owner focuses Undo and presses {string}', async (_world: World, key: string) => {
	page.getByRole('button', { name: 'Undo' }).element().focus();
	await expect.element(page.getByRole('button', { name: 'Undo' })).toHaveFocus();
	await userEvent.keyboard(`{${key}}`);
});

Then('Undo ran', (world: World) => {
	expect(world.undos).toBe(1);
});

Then('no snackbar shows', async () => {
	await expect.poll(status).toBeNull();
});

Then('the page has the focus', async () => {
	await expect.element(page.getByRole('main')).toHaveFocus();
});

When('the Owner swipes the snackbar {int} px sideways', (_world: World, distance: number) => {
	const target = status()!;
	const box = target.getBoundingClientRect();
	const y = box.top + box.height / 2;
	const at = (type: string, x: number) =>
		target.dispatchEvent(
			new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y })
		);
	at('pointerdown', box.left + 10);
	for (let step = 1; step <= 10; step++) at('pointermove', box.left + 10 + (distance * step) / 10);
	at('pointerup', box.left + 10 + distance);
});
