import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { devicePrograms } from '#lib/device-store.js';
import ProgramsPage from '../../routes/programs/+page.svelte';
import ProgramPage from '../../routes/programs/[program]/+page.svelte';
import ArchivedPage from '../../routes/programs/archived/+page.svelte';
import { resetRouter } from './fake-router.svelte.js';
import RoutedPages from './RoutedPages.svelte';

export interface ProgramsWorld {
	screen: RenderResult<Component, typeof AppShell>;
}

const PAGES: Record<string, Component> = new Proxy(
	{},
	{
		get: (_, path) => {
			if (path === '/programs') return ProgramsPage;
			if (path === '/programs/archived') return ArchivedPage;
			if (typeof path === 'string' && path.startsWith('/programs/')) return ProgramPage;
			return undefined;
		}
	}
);

export const main = (world: ProgramsWorld) => world.screen.getByRole('main');

export async function addProgram(name: string, workoutDays: number, perWeek: number) {
	const programs = await devicePrograms();
	const created = await programs.create({ name, perWeek });
	if (!created.ok) throw new Error(`could not create ${name}: ${created.problem}`);
	for (let day = 2; day <= workoutDays; day++) {
		const added = await programs.addWorkoutDay(created.id, `Day ${day}`);
		if (!added.ok) throw new Error(`could not add Day ${day}: ${added.problem}`);
	}
	return created.id;
}

export async function openPrograms(world: ProgramsWorld) {
	await resetRouter('/programs');
	world.screen = await render(RoutedPages, { pages: PAGES }, { wrapper: AppShell });
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'Programs' }))
		.toBeVisible();
}
