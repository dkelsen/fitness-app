import { flushSync, type Component } from 'svelte';
import { expect, vi } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '../components/AppShell.svelte';
import { deviceExercises } from '../device-store.js';
import { itemAction } from '../exercises/item-action.js';
import AddedPage from '../../routes/exercises/added/+page.svelte';
import AllPage from '../../routes/exercises/all/+page.svelte';
import { addToDevice, aliasOf, type AliasWorld } from './exercise-screens.js';
import { placeOf } from './measure.js';

export interface ItemActionWorld extends AliasWorld {
	screen: RenderResult<Component, typeof AppShell>;
	deleting: string;
	fabBox: ReturnType<typeof placeOf>;
}

async function openListPage(world: ItemActionWorld, screen: Component) {
	world.screen = await render(screen, {}, { wrapper: AppShell });
	await expect
		.element(world.screen.getByRole('button', { name: 'Search Exercises', exact: true }))
		.toBeVisible();
}

export async function openAddedWith(world: ItemActionWorld, ...names: string[]) {
	world.suffix = crypto.randomUUID().slice(0, 8);
	world.aliased = names;
	for (const name of names) await addToDevice(aliasOf(world, name), 'biceps');
	await openListPage(world, AddedPage);
	await expect.element(rowLink(world, names.at(-1)!)).toBeVisible();
}

export async function openAllWith(world: ItemActionWorld, name: string) {
	world.suffix = crypto.randomUUID().slice(0, 8);
	world.deleting = await addToDevice(aliasOf(world, name), 'quads');
	await openListPage(world, AllPage);
	await expect.element(addButton(world)).toBeVisible();
	world.fabBox = placeOf(addButton(world).element());
}

export const rowLink = (world: ItemActionWorld, name: string) =>
	world.screen
		.getByRole('main')
		.getByRole('link', { name: new RegExp(`^${aliasOf(world, name)}`) });

export const moreButton = (world: ItemActionWorld, name: string) =>
	world.screen.getByRole('button', { name: `More actions for ${aliasOf(world, name)}` });

export const addButton = (world: ItemActionWorld) =>
	world.screen.getByRole('button', { name: 'Add Exercise', exact: true });

export const deletedSnackbar = (world: ItemActionWorld) =>
	world.screen.getByRole('status').filter({ hasText: 'deleted' });

export async function openRowMenu(world: ItemActionWorld, name: string) {
	await moreButton(world, name).click();
	await expect.element(world.screen.getByRole('menu')).toBeVisible();
}

export async function deleteFromRowMenu(world: ItemActionWorld, name: string) {
	await moreButton(world, name).click();
	await world.screen.getByRole('menu').getByRole('menuitem', { name: 'Delete' }).click();
}

export async function deleteWithItemAction(world: ItemActionWorld) {
	const library = await deviceExercises();
	const exercise = (await library.find(world.deleting))!;
	expect(await itemAction(library, exercise).run()).toBe(true);
}

export async function deleteWithItemActionAndWait(world: ItemActionWorld, seconds: number) {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	try {
		await deleteWithItemAction(world);
		vi.advanceTimersByTime(seconds * 1000);
		flushSync();
	} finally {
		vi.useRealTimers();
	}
}

export async function tapUndo(world: ItemActionWorld) {
	await deletedSnackbar(world).getByRole('button', { name: 'Undo' }).click();
}

export async function expectNoUndoMessage(world: ItemActionWorld) {
	await expect
		.element(world.screen.getByRole('status').getByRole('button', { name: 'Close message' }))
		.not.toBeInTheDocument();
}
