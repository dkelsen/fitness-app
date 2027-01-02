import type { Component } from 'svelte';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import { devicePrograms, deviceTraining } from '#lib/device-store.js';
import type { Prescription, PrescriptionDraft } from '#lib/programs/programs.js';
import { searchOf } from '#lib/training/cycle-day-address.js';
import type { CycleDayPlace } from '#lib/training/training.js';
import HomePage from '../../routes/+page.svelte';
import CycleDayPage from '../../routes/cycle-day/+page.svelte';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import LoggingRoute from '../../routes/logging/+page.svelte';
import ProgramsPage from '../../routes/programs/+page.svelte';
import ProgressPage from '../../routes/progress/+page.svelte';
import ExerciseProgressPage from '../../routes/progress/[id]/+page.svelte';
import { goto, openAppFromElsewhere, page as router } from './fake-router.svelte.js';
import { exerciseId } from './program-screen.js';
import { ROTATIONS } from './rotations.js';
import RoutedPages from './RoutedPages.svelte';

export interface TrainingScreen {
	screen: RenderResult<Component, typeof AppShell>;
	opens?: () => Promise<void>;
}

const PAGES: Record<string, Component> = {
	'/': HomePage,
	'/cycle-day': CycleDayPage,
	'/exercises/[id]': ExercisePage,
	'/progress': ProgressPage,
	'/progress/[id]': ExerciseProgressPage,
	'/logging': LoggingRoute,
	'/programs': ProgramsPage
};

export async function openPage(
	world: TrainingScreen,
	path: string,
	params: Record<string, string> = {}
) {
	await openAppFromElsewhere('/');
	if (path !== '/') await goto(path);
	router.params = params;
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

export async function finishCycleOf(programId: string) {
	await startCycleOf(programId, 1);
	const training = await deviceTraining();
	const { cycle } = await training.home.read();
	for (const { week, day } of cycle?.weeks.flat() ?? []) {
		const skipped = await training.skipCycleDay({ cycleId: cycle!.id, week, day });
		if (!skipped.ok) throw new Error(`could not skip a Cycle Day: ${skipped.problem}`);
	}
}

export async function emptyProgram(programId: string) {
	const programs = await devicePrograms();
	for (const day of await programs.workoutDays(programId))
		for (const { id } of await programs.prescriptions(day.id)) {
			const removed = await programs.removePrescription(id);
			if (!removed.ok) throw new Error(`could not empty ${day.name}: ${removed.problem}`);
		}
}

export async function archiveTrained(programId: string) {
	await startCycleOf(programId);
	const [day] = await (await devicePrograms()).workoutDays(programId);
	const [planned] = await (await devicePrograms()).prescriptions(day.id);
	await logSets(planned, ['20 × 12']);
	await finishDay(await placeOf(1, 1));
	const archived = await (await devicePrograms()).archive(programId);
	if (!archived.ok) throw new Error(`could not archive the Program: ${archived.problem}`);
}

export async function givenPushInProgress() {
	await givenTrainableProgram('Upper Lower');
	const programId = await givenTrainableProgram('Push Pull Legs');
	await startCycleOf(programId);
	const programs = await devicePrograms();
	const [push, , legs] = await programs.workoutDays(programId);
	const [inLegs] = await programs.prescriptions(legs.id);
	await logSets(inLegs, ['20 × 12'], await placeOf(1, 3));
	await finishDay(await placeOf(1, 3));
	const [inPush] = await programs.prescriptions(push.id);
	await logSets(inPush, ['20 × 12']);
}

export async function chooseInMenu(world: TrainingScreen, menu: string, item: string) {
	await world.screen.getByRole('button', { name: menu, exact: true }).click();
	await world.screen.getByRole('menuitem', { name: item, exact: true }).click();
}

export interface Planned {
	exercise: string;
	plan?: PrescriptionDraft;
}

export async function givenDayPlanned(name: string, held: readonly Planned[]) {
	const programs = await devicePrograms();
	const programId = await givenProgramOnDevice('Push Pull Legs');
	const day = (await programs.workoutDays(programId)).find((one) => one.name === name);
	if (!day) throw new Error(`Push Pull Legs has no Workout Day ${name}`);
	const ids = await Promise.all(held.map(({ exercise }) => exerciseId(exercise)));
	const added = await programs.addPrescriptions(day, ids);
	if (!added.ok) throw new Error(`could not add to ${name}: ${added.problem}`);
	const prescriptions = await programs.prescriptions(day.id);
	for (const [at, { plan }] of held.entries()) {
		if (!plan) continue;
		const edited = await programs.editPrescription(prescriptions[at].id, plan);
		if (!edited.ok) throw new Error(`could not plan ${held[at].exercise}: ${edited.problem}`);
	}
	await startCycleOf(programId);
	return prescriptions;
}

export async function givenSupersetPlanned(name: string, exercises: readonly string[]) {
	const [upper, lower] = await givenDayPlanned(
		name,
		exercises.map((exercise) => ({ exercise }))
	);
	const joined = await (await devicePrograms()).joinSuperset(upper.id, lower.id);
	if (!joined.ok) throw new Error(`could not join ${name}: ${joined.problem}`);
}

export async function expectOneCard(
	world: TrainingScreen,
	[upper, lower]: readonly string[],
	label: string
) {
	const cards = world.screen
		.getByRole('main')
		.getByRole('list', { name: 'Exercises' })
		.getByRole('listitem');
	const both = cards.filter({ hasText: upper }).filter({ hasText: lower });
	await expect.element(both).toBeVisible();
	const group = both.getByRole('group', { name: label, exact: true });
	await expect.element(group).toBeInTheDocument();
	return group;
}

export async function placeOf(week: number, day: number): Promise<CycleDayPlace> {
	const { cycle } = await (await deviceTraining()).home.read();
	if (!cycle) throw new Error('no Cycle runs');
	return { cycleId: cycle.id, week, day };
}

export async function skipUntil(week: number, day: number) {
	const training = await deviceTraining();
	const { cycle } = await training.home.read();
	for (const before of cycle?.weeks.flat() ?? []) {
		if (before.week === week && before.day === day) return;
		const skipped = await training.skipCycleDay(await placeOf(before.week, before.day));
		if (!skipped.ok) throw new Error(`could not skip a Cycle Day: ${skipped.problem}`);
	}
}

export async function logSets(
	planned: Prescription,
	texts: readonly string[],
	place?: CycleDayPlace
) {
	const training = await deviceTraining();
	for (const [at, text] of texts.entries()) {
		const [weight, count] = text.split(' × ');
		const on = place ?? (await placeOf(1, 1));
		const page = await training.logging(on).read();
		const box = page?.exercises.find(({ id }) => id === planned.id)?.boxes[at];
		if (!box) throw new Error(`${planned.exercise} has no Set ${at + 1} to log`);
		const logged = await training.log(on, { ...box.place, weight, count });
		if (!logged.ok) throw new Error(`could not log ${text}: ${logged.problem}`);
	}
}

export async function finishDay(place: CycleDayPlace) {
	const training = await deviceTraining();
	const page = await training.logging(place).read();
	const finished = await training.finish(place, page?.sessionId);
	if (!finished.ok) throw new Error(`could not finish: ${finished.problem}`);
}

export async function givenLastTime(planned: Prescription, texts: readonly string[]) {
	await logSets(planned, texts);
	await finishDay(await placeOf(1, 1));
	const { cycle } = await (await deviceTraining()).home.read();
	if (!cycle) throw new Error('no Cycle runs');
	await startCycleOf(cycle.programId);
}

export async function openCycleDayPage(world: TrainingScreen, week: number, day: number) {
	await openPage(world, `/cycle-day?${searchOf(await placeOf(week, day))}`);
}

export async function openLoggingPage(world: TrainingScreen) {
	await openPage(world, `/logging?${searchOf(await placeOf(1, 1))}`);
}

export const setBox = (world: TrainingScreen, number: number) =>
	world.screen.getByRole('main').getByRole('button', { name: new RegExp(`^Set ${number}\\b`) });

export const startForm = () => browser.getByRole('dialog', { name: 'Start a Cycle', exact: true });

export const programChoice = (name: string) =>
	startForm().getByRole('radio', { name: new RegExp(`^${name}`) });

export const weeksField = () => startForm().getByRole('textbox', { name: 'Cycle Weeks' });
