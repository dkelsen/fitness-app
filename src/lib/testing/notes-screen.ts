import { expect } from 'vitest';
import { deviceExercises, deviceTraining } from '#lib/device-store.js';
import { draftOf } from '#lib/exercises/exercises.js';
import { exerciseId } from './program-screen.js';
import {
	givenDayPlanned,
	givenLastTime,
	openLoggingPage,
	placeOf,
	type TrainingScreen
} from './training-screen.js';

export type NoteName = 'Exercise Note' | 'Session Note';

export type NoteScreen = TrainingScreen & {
	exerciseId: string;
	changing: NoteName;
	editing: string;
};

export const PLAN = { sets: 3, from: 6, to: 8 };

export async function exerciseOf(world: NoteScreen) {
	const exercise = await (await deviceExercises()).find(world.exerciseId);
	if (!exercise) throw new Error('the Exercise is not on this Device');
	return exercise;
}

export const cardOf = (world: NoteScreen) =>
	world.screen
		.getByRole('main')
		.getByRole('list', { name: 'Exercises', exact: true })
		.getByRole('listitem');

export async function openCard(world: NoteScreen) {
	const { name } = await exerciseOf(world);
	await givenDayPlanned('Push', [{ exercise: name, plan: PLAN }]);
	await openLoggingPage(world);
	await expect.element(cardOf(world)).toBeVisible();
}

export async function writeSessionNote(id: string, note: string) {
	const saved = await (await deviceTraining()).saveSessionNote(await placeOf(1, 1), id, note);
	if (!saved.ok) throw new Error(`could not save the Session Note: ${saved.problem}`);
}

export async function planToday(world: NoteScreen, name: string, plan = PLAN) {
	world.exerciseId = await exerciseId(name);
	const [planned] = await givenDayPlanned('Push', [{ exercise: name, plan }]);
	return planned;
}

export async function changeExerciseNote(world: NoteScreen, note: string) {
	const edit = { ...draftOf(await exerciseOf(world)), note };
	const saved = await (await deviceExercises()).edit(world.exerciseId, edit);
	if (!saved.ok) throw new Error(`could not save the Exercise Note: ${saved.problem}`);
}

export async function writeExerciseNote(world: NoteScreen, name: string, note: string) {
	world.exerciseId = await exerciseId(name);
	await changeExerciseNote(world, note);
}

export async function givenAllNotes(
	world: NoteScreen,
	name: string,
	plan: typeof PLAN,
	[lasting, today, last]: readonly string[]
) {
	await writeExerciseNote(world, name, lasting);
	const planned = await planToday(world, name, plan);
	await writeSessionNote(planned.exerciseId, last);
	await givenLastTime(planned, ['80 × 8']);
	await writeSessionNote(planned.exerciseId, today);
}
