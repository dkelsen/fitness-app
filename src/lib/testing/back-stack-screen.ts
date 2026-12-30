import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import AppShell from '../components/AppShell.svelte';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import GroupPage from '../../routes/exercises/[group=muscleGroup]/+page.svelte';
import { addToDevice } from './exercise-screens.js';
import { goto, page as router, resetRouter } from './fake-router.svelte.js';
import RoutedPages from './RoutedPages.svelte';

export async function openNewExercisePageFrom(from: string) {
	const name = `Back Curl ${crypto.randomUUID().slice(0, 6)}`;
	const id = await addToDevice(name, 'biceps');
	await resetRouter(from);
	await goto(`/exercises/${id}`);
	router.params = { id, group: from.split('/').at(-1)! };
	const pages = { [from]: GroupPage, [`/exercises/${id}`]: ExercisePage };
	await render(RoutedPages, { pages }, { wrapper: AppShell });
	await expect
		.element(page.getByRole('heading', { level: 1, name, exact: true }))
		.toBeInTheDocument();
}

export const pageBack = () =>
	page.getByRole('main').getByRole('button', { name: 'Back', exact: true });

export async function tapPageBack() {
	const before = router.url.pathname;
	await pageBack().click();
	await expect.poll(() => router.url.pathname).not.toBe(before);
}
