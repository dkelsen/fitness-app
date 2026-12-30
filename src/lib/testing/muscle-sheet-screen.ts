import { expect, vi } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExerciseDialog from '../exercises/ExerciseDialog.svelte';
import type { MuscleKey } from '../exercises/muscles.js';

export interface MuscleSheetWorld {
	screen: RenderResult<typeof ExerciseDialog>;
}

const SHEETS = { primary: 'Primary Muscle', secondary: 'Secondary Muscles' } as const;
export type Which = keyof typeof SHEETS;

export const sheet = (world: MuscleSheetWorld, which: Which) =>
	world.screen.getByRole('dialog', { name: SHEETS[which], exact: true });
export const pickRow = (world: MuscleSheetWorld, which: Which) =>
	world.screen.getByRole('button', {
		name: new RegExp(`^${which === 'primary' ? 'Primary' : 'Secondary'} Muscle`)
	});
export const radio = (world: MuscleSheetWorld, name: string) =>
	sheet(world, 'primary').getByRole('radio', { name, exact: true });
export const checkbox = (world: MuscleSheetWorld, name: string) =>
	sheet(world, 'secondary').getByRole('checkbox', { name, exact: true });
export const doneButton = (world: MuscleSheetWorld, which: Which) =>
	sheet(world, which).getByRole('button', { name: 'Done', exact: true });
export const choices = (world: MuscleSheetWorld, which: Which) =>
	sheet(world, which).getByRole(which === 'primary' ? 'radiogroup' : 'group', {
		name: SHEETS[which]
	});

export async function openSheet(world: MuscleSheetWorld, which: Which) {
	await pickRow(world, which).click();
	await expect.element(sheet(world, which)).toBeVisible();
}

export async function closed(world: MuscleSheetWorld, which: Which) {
	await expect.element(sheet(world, which)).not.toBeInTheDocument();
}

export const renderExerciseEditor = (
	name: string,
	primaryMuscle?: MuscleKey,
	secondaryMuscles: MuscleKey[] = []
) =>
	render(ExerciseDialog, {
		editing: {
			id: 'muscle-sheet',
			name,
			primaryMuscle,
			secondaryMuscles,
			timed: false,
			archived: false,
			note: ''
		},
		exercises: [],
		onsave: vi.fn(() => Promise.resolve(undefined))
	});

export async function edit(
	world: MuscleSheetWorld,
	name: string,
	primaryMuscle?: MuscleKey,
	secondaryMuscles: MuscleKey[] = []
) {
	world.screen = await renderExerciseEditor(name, primaryMuscle, secondaryMuscles);
}

const clickWithoutWaitingForMotion = (target: Element) =>
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

export async function pickPrimaryAtOnce(world: MuscleSheetWorld, name: string) {
	clickWithoutWaitingForMotion(pickRow(world, 'primary').element());
	await expect.element(radio(world, name)).toBeInTheDocument();
	clickWithoutWaitingForMotion(radio(world, name).element());
	await expect.element(radio(world, name)).toBeChecked();
	clickWithoutWaitingForMotion(doneButton(world, 'primary').element());
	await closed(world, 'primary');
}

export async function expectPickedInView(world: MuscleSheetWorld, name: string) {
	await expect.element(radio(world, name)).toBeChecked();
	await expect
		.poll(() => {
			const frame = sheet(world, 'primary').element().getBoundingClientRect();
			const row = radio(world, name).element().closest('label')!.getBoundingClientRect();
			return row.top >= frame.top && row.bottom <= Math.min(frame.bottom, innerHeight);
		})
		.toBe(true);
}
