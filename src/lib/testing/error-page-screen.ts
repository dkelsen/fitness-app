import type { Component } from 'svelte';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import AllExercisesPage from '../../routes/exercises/all/+page.svelte';
import ErrorPage from '../../routes/+error.svelte';
import { page as router, resetRouter } from './fake-router.svelte.js';

export const errorTitle = (name: string) =>
	page.getByRole('heading', { level: 1, name, exact: true });

export const errorButton = (name: string) => page.getByRole('button', { name, exact: true });

export async function lookOfTitle(name: string) {
	await expect.element(errorTitle(name)).toBeVisible();
	const heading = errorTitle(name).element();
	const box = heading.getBoundingClientRect();
	const style = getComputedStyle(heading);
	return {
		x: box.x,
		y: box.y,
		font: { size: style.fontSize, weight: style.fontWeight, family: style.fontFamily }
	};
}

export async function lookOfAllExercisesTitle() {
	const allExercises = await render(AllExercisesPage as Component);
	const look = await lookOfTitle('All Exercises');
	await allExercises.unmount();
	return look;
}

export async function showErrorPage(status: number): Promise<void> {
	router.status = status;
	await render(ErrorPage as Component);
}

export async function openError(status: number): Promise<void> {
	await resetRouter('/programs/no-such-program');
	await showErrorPage(status);
}
