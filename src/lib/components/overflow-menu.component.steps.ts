import { Given, Then, When } from 'quickpickle';
import { createRawSnippet, mount, unmount } from 'svelte';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import OverflowMenu from './OverflowMenu.svelte';
import SwipeRow from './SwipeRow.svelte';
import { expectFocus } from '#lib/testing/common.component.steps.js';
import { holdOpeningAt } from '#lib/testing/hold-opening.js';
import { twoFrames } from '#lib/testing/measure.js';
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
			.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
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

const pointer = (type: string) =>
	new PointerEvent(type, {
		bubbles: true,
		pointerId: 7,
		pointerType: 'touch',
		isPrimary: true,
		button: 0,
		buttons: type === 'pointerup' ? 0 : 1
	});

When(
	'a press starts outside {string} and its release clicks it',
	async (_world: World, name: string) => {
		const button = page.getByRole('button', { name, exact: true }).element();
		document.body.dispatchEvent(pointer('pointerdown'));
		document.body.dispatchEvent(pointer('pointerup'));
		button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		await new Promise(requestAnimationFrame);
	}
);

When('a script clicks {string}', async (_world: World, name: string) => {
	(page.getByRole('button', { name, exact: true }).element() as HTMLElement).click();
	await new Promise(requestAnimationFrame);
});

Given('a swipeable row with a ⋮ menu {string}', async (_world: World, label: string) => {
	await render(SwipeRow, {
		label: 'Delete',
		name: 'Row Two',
		icon: { d: 'M6 6l12 12' },
		run: () => Promise.resolve(true),
		children: createRawSnippet(() => ({
			render: () => '<div style="display:flex;align-items:center;min-height:56px"></div>',
			setup: (target) => {
				const menu = mount(OverflowMenu, {
					target,
					props: { name: 'row-menu:two', label, items: [{ label: 'Delete', run: () => {} }] }
				});
				return () => void unmount(menu);
			}
		}))
	});
});

When(
	'the Owner holds {string} down by touch, and no click follows',
	async (_world: World, name: string) => {
		const button = page.getByRole('button', { name, exact: true }).element();
		button.dispatchEvent(pointer('pointerdown'));
		button.dispatchEvent(new Event('contextmenu', { bubbles: true, cancelable: true }));
		await new Promise((resolve) => setTimeout(resolve, 500));
		button.dispatchEvent(pointer('pointerup'));
		await new Promise(requestAnimationFrame);
	}
);

When(
	'the Owner taps {string}, and {int} ms later taps the last menu item with a finger',
	async (_world: World, name: string, ms: number) => {
		await Promise.all([
			holdOpeningAt(ms, () => page.getByRole('menu').query()),
			commands.tap(page.getByRole('button', { name, exact: true }).selector)
		]);
		await commands.tap(page.getByRole('menuitem').last().selector);
		await twoFrames();
	}
);

Then('the last menu item ran once', async (world: World) => {
	await expect.poll(() => world.lastItemRuns).toBe(1);
});
