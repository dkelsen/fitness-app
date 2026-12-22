import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectFocus } from '#lib/testing/common.component.steps.js';
import type { World } from './shell-stage.component.steps.js';

const menus = () => page.getByRole('menu', { includeHidden: true }).elements().length;

When('the Owner taps {string} in search', async (_world: World, name: string) => {
	await page
		.getByRole('dialog', { name: 'Search Exercises' })
		.getByRole('button', { name })
		.click();
});

When('the Owner taps {string}', async (_world: World, name: string) => {
	await page.getByRole('button', { name }).click();
});

Then('one menu is open', async () => {
	await expect.element(page.getByRole('menu')).toBeVisible();
	expect(menus()).toBe(1);
});

When('the Owner presses {string}', async (_world: World, key: string) => {
	await userEvent.keyboard(`{${key}}`);
});

Then('no menu is open', async () => {
	await expect.poll(menus).toBe(0);
});

Then('search is still open', async (world: World) => {
	await expect.element(page.getByRole('dialog', { name: 'Search Exercises' })).toBeVisible();
	expect(world.searchClosed).toBe(0);
});

When('the Owner presses outside the menu without letting go', async () => {
	await expect.element(page.getByRole('menu')).toBeVisible();
	page
		.getByRole('button', { name: 'Close menu' })
		.element()
		.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0 }));
});

When(
	'the Owner presses outside the menu and the click lands on the link {string}',
	async (_world: World, name: string) => {
		await expect.element(page.getByRole('menu')).toBeVisible();
		page
			.getByRole('button', { name: 'Close menu' })
			.element()
			.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0 }));
		page
			.getByRole('link', { name })
			.element()
			.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
	}
);

Then('the row did not open', (world: World) => {
	expect(world.rowOpened).toBe(0);
});

When(
	'the Owner tabs to {string} and presses {string}',
	async (_world: World, name: string, key: string) => {
		const target = page.getByRole('button', { name }).element();
		for (let tabs = 0; tabs < 30 && document.activeElement !== target; tabs++) {
			await userEvent.keyboard('{Tab}');
		}
		expect(document.activeElement).toBe(target);
		await userEvent.keyboard(`{${key}}`);
	}
);

const firstItem = () => page.getByRole('menuitem').first();

Then('the first menu item has the focus ring', async () => {
	await expectFocus(firstItem(), { ring: true });
});

Then('the first menu item has the focus but no focus ring', async () => {
	await expectFocus(firstItem(), { ring: false });
});

When(
	'the Owner taps outside the menu with a finger and lifts it after {int} ms',
	async (_world: World, ms: number) => {
		await expect.element(page.getByRole('menu')).toBeVisible();
		await commands.tap(page.getByRole('button', { name: 'Close menu', exact: true }).selector, ms);
	}
);
