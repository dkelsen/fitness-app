import { beforeEach, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import {
	errorButton,
	errorTitle,
	lookOfAllExercisesTitle,
	lookOfTitle,
	openError
} from '../lib/testing/error-page-screen.js';

beforeEach(() => commands.emulateMotion('reduce'));

const says = (text: string) => page.getByRole('main').getByText(text);

it('An unknown URL says "Nothing here", laid out like the All Exercises page, with Go to Home and no Try again', async () => {
	const allExercisesTitle = await lookOfAllExercisesTitle();

	await openError(404);

	expect(await lookOfTitle('Nothing here')).toEqual(allExercisesTitle);
	await expect.element(says("This page doesn't exist.")).toBeVisible();
	await expect.element(errorButton('Go to Home')).toBeVisible();
	expect(errorButton('Try again').elements()).toHaveLength(0);
});

it('Any other error says "Something went wrong", laid out like the All Exercises page', async () => {
	const allExercisesTitle = await lookOfAllExercisesTitle();

	await openError(500);

	expect(await lookOfTitle('Something went wrong')).toEqual(allExercisesTitle);
	await expect.element(says("This page couldn't load.")).toBeVisible();
	await expect.element(page.getByRole('main')).toBeVisible();
	expect(errorTitle('Nothing here').elements()).toHaveLength(0);
	await expect.element(errorButton('Try again')).toBeVisible();
	await expect.element(errorButton('Go to Home')).toBeVisible();
});
