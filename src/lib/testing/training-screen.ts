import type { Component } from 'svelte';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { devicePrograms, deviceTraining } from '#lib/device-store.js';
import HomePage from '../../routes/+page.svelte';
import CycleDayPage from '../../routes/cycle-day/+page.svelte';
import ProgramsPage from '../../routes/programs/+page.svelte';
import { goto, resetRouter } from './fake-router.svelte.js';
import { exerciseId } from './program-screen.js';
import RoutedPages from './RoutedPages.svelte';

export interface TrainingScreen {
	screen: RenderResult<Component, typeof AppShell>;
}

const PAGES: Record<string, Component> = {
	'/': HomePage,
	'/cycle-day': CycleDayPage,
	'/programs': ProgramsPage
};

const ROTATIONS: Record<string, string[]> = {
	'Push Pull Legs': ['Push', 'Pull', 'Legs'],
	'Upper Lower': ['Upper', 'Lower']
};

export async function openPage(world: TrainingScreen, path: string) {
	await resetRouter('/');
	if (path !== '/') await goto(path);
	world.screen = await render(RoutedPages, { pages: PAGES }, { wrapper: AppShell });
	await expect.element(world.screen.getByRole('main')).toBeVisible();
}

export async function givenProgramOnDevice(name: string, days = ROTATIONS[name]) {
	const programs = await devicePrograms();
	const created = await programs.create({ name, perWeek: 4 });
	if (!created.ok) throw new Error(`could not create ${name}: ${created.problem}`);
	const [first] = await programs.workoutDays(created.id);
	const renamed = await programs.renameWorkoutDay(first.id, days[0]);
	if (!renamed.ok) throw new Error(`could not name ${days[0]}: ${renamed.problem}`);
	for (const day of days.slice(1)) {
		const added = await programs.addWorkoutDay(created.id, day);
		if (!added.ok) throw new Error(`could not add ${day}: ${added.problem}`);
	}
	return created.id;
}

export async function fillProgram(programId: string) {
	const programs = await devicePrograms();
	const exercise = await exerciseId('Cable Fly');
	for (const day of await programs.workoutDays(programId)) {
		if ((await programs.prescriptions(day.id)).length) continue;
		const added = await programs.addPrescriptions(day, [exercise]);
		if (!added.ok) throw new Error(`could not add to ${day.name}: ${added.problem}`);
	}
}

export async function givenTrainableProgram(name: string) {
	const id = await givenProgramOnDevice(name);
	await fillProgram(id);
	return id;
}

export async function startCycleOf(programId: string, weeks = 10) {
	await fillProgram(programId);
	const started = await (await deviceTraining()).start({ programId, weeks });
	if (!started.ok) throw new Error(`could not start a Cycle: ${started.problem}`);
}

export const startForm = () => browser.getByRole('dialog', { name: 'Start a Cycle', exact: true });

export const programChoice = (name: string) =>
	startForm().getByRole('radio', { name: new RegExp(`^${name}`) });

export const weeksField = () => startForm().getByRole('textbox', { name: 'Cycle Weeks' });
