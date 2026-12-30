import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '../components/AppShell.svelte';
import type { MuscleKey } from '../exercises/muscles.js';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import { addToDevice, aliasOf, type AliasWorld } from './exercise-screens.js';
import { goto, page as router, resetRouter } from './fake-router.svelte.js';

export interface ExercisePageWorld extends AliasWorld {
	screen: RenderResult<Component, typeof AppShell>;
}

export const main = (world: ExercisePageWorld) => world.screen.getByRole('main');
export const title = (world: ExercisePageWorld, name: string) =>
	main(world).getByRole('heading', { level: 1, name: aliasOf(world, name), exact: true });
export const editSheet = (world: ExercisePageWorld) =>
	world.screen.getByRole('dialog', { name: 'Edit Exercise' });
export const nameField = (world: ExercisePageWorld) =>
	editSheet(world).getByRole('textbox', { name: 'Name' });
export const discardDialog = (world: ExercisePageWorld) =>
	world.screen.getByRole('alertdialog', { name: 'Discard changes?' });

export async function openExercisePage(
	world: ExercisePageWorld,
	name: string,
	primaryMuscle: string,
	from?: string,
	secondaryMuscles: string[] = []
) {
	if (from) await resetRouter(from);
	world.suffix = crypto.randomUUID().slice(0, 8);
	const id = await addToDevice(
		aliasOf(world, name),
		primaryMuscle as MuscleKey,
		secondaryMuscles as MuscleKey[]
	);
	if (from) await goto(`/exercises/${id}`);
	router.params = { id };
	world.screen = await render(ExercisePage, {}, { wrapper: AppShell });
	await expect.element(title(world, name)).toBeVisible();
}

export async function openEdit(world: ExercisePageWorld) {
	await main(world).getByRole('button', { name: 'Edit', exact: true }).click();
	await expect.element(editSheet(world)).toBeVisible();
}

export async function openSettledEdit(world: ExercisePageWorld) {
	await openEdit(world);
	const sheet = editSheet(world).element();
	await Promise.all(sheet.getAnimations().map((motion) => motion.finished));
}

export async function changeName(world: ExercisePageWorld, name: string) {
	await nameField(world).fill(aliasOf(world, name));
}

export async function tapClose(world: ExercisePageWorld) {
	await editSheet(world).getByRole('button', { name: 'Close', exact: true }).click();
}

export async function changeNameAndTapClose(world: ExercisePageWorld, name: string) {
	await changeName(world, name);
	await tapClose(world);
	await expect.element(discardDialog(world)).toBeVisible();
}

export async function tapInDiscardDialog(world: ExercisePageWorld, label: string) {
	await discardDialog(world).getByRole('button', { name: label, exact: true }).click();
}
