import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import NavBar from '../components/NavBar.svelte';
import { resetRouter } from './fake-router.svelte.js';

export interface NavBarWorld {
	nav: Pick<RenderResult<Component>, 'getByRole'>;
}

export const bar = (world: NavBarWorld) => world.nav.getByRole('navigation', { name: 'Main' });
export const destination = (world: NavBarWorld, name: string) =>
	bar(world).getByRole('button', { name: new RegExp(`^${name}`) });

export async function showNavBar(world: NavBarWorld, path: string) {
	await resetRouter(path);
	world.nav = await render(NavBar);
}

export async function expectDestinations(world: NavBarWorld, names: string[]) {
	await expect.element(bar(world)).toBeVisible();
	expect(
		bar(world)
			.getByRole('button')
			.elements()
			.map((button) => button.textContent?.trim())
	).toEqual(names);
}

export async function expectCurrent(world: NavBarWorld, name: string) {
	await expect.element(destination(world, name)).toHaveAttribute('aria-current', 'page');
}

export function expectNotCurrent(world: NavBarWorld, name: string) {
	expect(destination(world, name).element()).not.toHaveAttribute('aria-current');
}

export async function expectNoSyncProblem(world: NavBarWorld) {
	await expect.element(destination(world, 'Settings')).toBeVisible();
	expect(
		bar(world).getByRole('button', { name: "Settings, changes can't sync" }).elements()
	).toHaveLength(0);
}
