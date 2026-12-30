import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import AppShell from '../components/AppShell.svelte';
import { deviceExercises } from '../device-store.js';
import { draftOf } from '../exercises/exercises.js';
import { addToDevice, aliasOf, type AliasWorld } from './exercise-screens.js';
import { goto, page as router, resetRouter } from './fake-router.svelte.js';

export interface ExerciseNoteWorld extends AliasWorld {
	screen: RenderResult<Component, typeof AppShell>;
	exerciseId: string;
}

export const editDialog = (world: ExerciseNoteWorld) =>
	world.screen.getByRole('dialog', { name: 'Edit Exercise' });
export const noteField = (world: ExerciseNoteWorld) =>
	editDialog(world).getByRole('textbox', { name: 'Exercise Note', exact: true });

export async function addExercise(world: ExerciseNoteWorld, name: string) {
	world.suffix = crypto.randomUUID().slice(0, 8);
	world.exerciseId = await addToDevice(aliasOf(world, name), 'chest');
}

export async function addExerciseWithNote(world: ExerciseNoteWorld, name: string, note: string) {
	await addExercise(world, name);
	const exercises = await deviceExercises();
	const exercise = (await exercises.find(world.exerciseId))!;
	const saved = await exercises.edit(exercise.id, { ...draftOf(exercise), note });
	expect(saved).toEqual({ ok: true });
}

export async function openExercisePage(world: ExerciseNoteWorld) {
	await resetRouter('/exercises');
	await goto(`/exercises/${world.exerciseId}`);
	router.params = { id: world.exerciseId };
	world.screen = await render(ExercisePage, {}, { wrapper: AppShell });
	await expect.element(world.screen.getByText('Logged as', { exact: true })).toBeVisible();
}

export async function changeNote(world: ExerciseNoteWorld, note: string) {
	await openExercisePage(world);
	await world.screen.getByRole('button', { name: 'Edit', exact: true }).click();
	await expect.element(editDialog(world)).toBeVisible();
	await noteField(world).fill(note);
}

export const valueOf = (world: ExerciseNoteWorld, label: string) => {
	const terms = [...world.screen.getByRole('main').element().querySelectorAll('dt')];
	return terms.find((term) => term.textContent?.trim() === label)?.nextElementSibling;
};
