import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AppShell from '../components/AppShell.svelte';
import AddedPage from '../../routes/exercises/added/+page.svelte';
import AllPage from '../../routes/exercises/all/+page.svelte';
import ArchivedPage from '../../routes/exercises/archived/+page.svelte';
import ExercisesPage from '../../routes/exercises/+page.svelte';
import ProgressPage from '../../routes/progress/+page.svelte';
import HomePage from '../../routes/+page.svelte';
import ProgramsPage from '../../routes/programs/+page.svelte';
import SettingsPage from '../../routes/settings/+page.svelte';

const PAGES: Record<string, Component> = {
	Home: HomePage,
	Programs: ProgramsPage,
	Exercises: ExercisesPage,
	Progress: ProgressPage,
	Settings: SettingsPage,
	'All Exercises': AllPage,
	Archived: ArchivedPage,
	'Added by you': AddedPage
};

export async function openShellPageNamed(name: string) {
	const screen = await render(PAGES[name], {}, { wrapper: AppShell });
	await expect.element(screen.getByRole('main')).toBeVisible();
	return screen;
}
