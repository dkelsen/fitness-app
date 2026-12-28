import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { deviceExercises, devicePrograms, deviceStore } from '#lib/device-store.js';
import { PRESCRIPTION, type PrescriptionDraft } from '#lib/programs/programs.js';
import ProgramPage from '../../routes/programs/[program]/+page.svelte';
import { page as router, resetRouter } from './fake-router.svelte.js';
import RoutedPages from './RoutedPages.svelte';

export interface ProgramScreen {
	screen: RenderResult<Component, typeof AppShell>;
	programId: string;
	day: string;
}

export const main = (world: ProgramScreen) => world.screen.getByRole('main');

export const rowOf = (world: ProgramScreen, name: string) =>
	main(world).getByRole('listitem').filter({ hasText: name });

const rowsOf = (world: ProgramScreen) =>
	main(world)
		.getByRole('list', { name: `Exercises in ${world.day}` })
		.getByRole('listitem');

export async function exerciseId(name: string) {
	const exercises = await deviceExercises();
	const found = (await exercises.list()).find((exercise) => exercise.name === name);
	if (found) return found.id;
	const added = await exercises.add({
		name,
		primaryMuscle: 'chest',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(`could not add ${name}: ${added.problem}`);
	return added.id;
}

export async function givenDayHolding(world: ProgramScreen, day: string, names: string[]) {
	const programs = await devicePrograms();
	const created = await programs.create({ name: `Program of ${day}`, perWeek: 4 });
	if (!created.ok) throw new Error(`could not create a Program: ${created.problem}`);
	world.programId = created.id;
	world.day = day;
	const [first] = await programs.workoutDays(created.id);
	const renamed = await programs.renameWorkoutDay(first.id, day);
	if (!renamed.ok) throw new Error(`could not name the Workout Day ${day}: ${renamed.problem}`);
	const ids = await Promise.all(names.map(exerciseId));
	const added = await programs.addPrescriptions({ ...first, name: day }, ids);
	if (!added.ok) throw new Error(`could not add to ${day}: ${added.problem}`);
	return first.id;
}

export async function givenDayHoldingAs(
	world: ProgramScreen,
	day: string,
	name: string,
	draft: PrescriptionDraft & { note?: string }
) {
	const dayId = await givenDayHolding(world, day, [name]);
	const [held] = await (await devicePrograms()).prescriptions(dayId);
	await (await deviceStore()).write(PRESCRIPTION.name, held.id, { ...draft });
}

export async function openProgramPage(world: ProgramScreen) {
	if (world.screen) return;
	const path = `/programs/${world.programId}`;
	await resetRouter(path);
	router.params = { program: world.programId };
	world.screen = await render(
		RoutedPages,
		{ pages: { [path]: ProgramPage } },
		{ wrapper: AppShell }
	);
	await vi.waitFor(() => main(world).getByRole('tablist', { name: 'Workout Days' }).element());
	await expect.element(rowsOf(world).first()).toBeInTheDocument();
}

export function rowTexts(world: ProgramScreen): string[] {
	return rowsOf(world)
		.elements()
		.map((element) => element.textContent ?? '');
}
