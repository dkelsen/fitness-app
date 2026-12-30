import type { Component } from 'svelte';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ExerciseRow from '../exercises/ExerciseRow.svelte';
import type { Exercise } from '../exercises/exercises.js';
import LetteredList from '../exercises/LetteredList.svelte';
import type { MuscleKey } from '../exercises/muscles.js';
import { boxOf } from './measure.js';

export interface RowLayoutWorld {
	margins?: HTMLElement;
}

const exercise = (name: string, primaryMuscle: MuscleKey = 'biceps'): Exercise => ({
	id: `row-layout-${name}`,
	name,
	primaryMuscle,
	secondaryMuscles: [],
	timed: false,
	archived: false,
	note: ''
});

function pageMargins(world: RowLayoutWorld): HTMLElement {
	world.margins = document.createElement('div');
	world.margins.style.padding = '0 var(--page-margin)';
	document.body.append(world.margins);
	return world.margins;
}

export const more = () => page.getByRole('button', { name: /^More actions for/ });
export const link = () => page.getByRole('link');
export const rowOf = () => link().element().closest('.exrow')!;
export const lines = () => {
	const [name, support] = [...link().element().children];
	return { name: boxOf(name), support: boxOf(support) };
};

export async function renderList(world: RowLayoutWorld, names: string[]) {
	await render(
		LetteredList as Component<{ exercises: Exercise[] }>,
		{ exercises: names.map((name) => exercise(name)) },
		{ baseElement: pageMargins(world) }
	);
	await expect.element(page.getByRole('link', { name: /^Bench Dip/ })).toBeVisible();
}

export function rowsUnderB(): Element[] {
	const section = page.getByRole('region', { name: 'B' }).element();
	return [...section.children].filter((child) => child.querySelector('a[href]'));
}

export async function renderRow(world: RowLayoutWorld, name: string, muscle: string) {
	await render(
		ExerciseRow,
		{ exercise: exercise(name, muscle.toLowerCase() as MuscleKey) },
		{ baseElement: pageMargins(world) }
	);
	await expect.element(more()).toBeVisible();
}

export async function renderRowWithoutMuscle(world: RowLayoutWorld, name: string) {
	world.margins?.remove();
	await render(
		ExerciseRow,
		{ exercise: exercise(name), muscle: false },
		{ baseElement: pageMargins(world) }
	);
	await expect.element(page.getByRole('link', { name })).toBeVisible();
}
