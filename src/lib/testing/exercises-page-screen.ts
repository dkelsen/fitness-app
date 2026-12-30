import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '../components/AppShell.svelte';
import { deviceStore } from '../device-store.js';
import { EXERCISE } from '../exercises/exercises.js';
import AllPage from '../../routes/exercises/all/+page.svelte';
import ArchivedPage from '../../routes/exercises/archived/+page.svelte';
import ExercisesPage from '../../routes/exercises/+page.svelte';
import { addToDevice } from './exercise-screens.js';
import { boxOf, colorOf, colorOfToken, middleOf } from './measure.js';
import { motionsStarted } from './motion-recorder.js';

export interface ExercisesPageWorld {
	screen: RenderResult<Component, typeof AppShell>;
	hint: DOMRect;
}

const PAGES: Record<string, Component> = {
	Exercises: ExercisesPage,
	'All Exercises': AllPage,
	Archived: ArchivedPage
};

export async function openExercisesPage(name: string) {
	const world = {} as ExercisesPageWorld;
	world.screen = await render(PAGES[name], {}, { wrapper: AppShell });
	await expect.element(main(world)).toBeVisible();
	return world;
}

export async function addArchivedExercise(name: string) {
	const id = await addToDevice(name, 'quads');
	await (await deviceStore()).write(EXERCISE.name, id, { archived: true });
}

export const main = (world: ExercisesPageWorld) => world.screen.getByRole('main');
const topAppBar = (world: ExercisesPageWorld) => main(world).element().querySelector('header')!;
const content = (world: ExercisesPageWorld) => topAppBar(world).parentElement!.lastElementChild!;
export const searchBar = (world: ExercisesPageWorld) =>
	world.screen.getByRole('button', { name: 'Search Exercises', exact: true });
const searchField = (world: ExercisesPageWorld) =>
	world.screen
		.getByRole('dialog', { name: 'Search Exercises', exact: true })
		.getByRole('searchbox', { name: 'Search Exercises', exact: true });
export const hubLink = (world: ExercisesPageWorld, name: string) =>
	main(world).getByRole('link', { name: new RegExp(`^${name}`) });
const countLine = (world: ExercisesPageWorld) => main(world).getByText(/^\d+ Exercises?$/);

export async function expectExerciseCount(world: ExercisesPageWorld) {
	await expect.element(countLine(world)).toBeVisible();
}

export async function expectLinkHeight(world: ExercisesPageWorld, name: string, pixels: number) {
	const link = hubLink(world, name);
	await expect.element(link).toBeVisible();
	expect(boxOf(link.element()).height).toBeGreaterThanOrEqual(pixels);
}

export async function expectSearchBarSays(world: ExercisesPageWorld, hint: string) {
	await expect.element(searchBar(world)).toBeVisible();
	expect(searchBar(world).element().textContent?.trim()).toBe(hint);
}

export async function expectSearchBarInTopBar(world: ExercisesPageWorld) {
	await expect.element(searchBar(world)).toBeVisible();
	expect(topAppBar(world).contains(searchBar(world).element())).toBe(true);
	const pill = boxOf(searchBar(world).element());
	expect(pill.height).toBe(56);
	expect(pill.y).toBe(24);
	expect(pill.x).toBe(24);
	expect(document.documentElement.clientWidth - (pill.x + pill.width)).toBe(24);
}

export async function expectScreenReaderTitle(world: ExercisesPageWorld, title: string) {
	const heading = main(world).getByRole('heading', { level: 1, name: title });
	await expect.element(heading).toBeInTheDocument();
	expect(boxOf(heading.element()).width).toBeLessThanOrEqual(1);
}

export async function expectContentUnderSearchBar(world: ExercisesPageWorld) {
	await expect.element(countLine(world)).toBeVisible();
	const pill = boxOf(searchBar(world).element());
	expect(boxOf(content(world)).y).toBeGreaterThanOrEqual(pill.y + pill.height + 24);
	expect(boxOf(content(world).firstElementChild!).x).toBe(pill.x);
}

export async function tapSearchBar(world: ExercisesPageWorld) {
	const hint = searchBar(world).element().querySelector('span')!;
	world.hint = boxOf(hint);
	await searchBar(world).click();
}

export async function expectFieldInPlaceOfHint(world: ExercisesPageWorld) {
	const hint = world.hint;
	await expect.element(searchField(world)).toHaveFocus();
	const field = searchField(world).element();
	const box = boxOf(field);
	expect(Math.abs(box.x - hint.x)).toBeLessThanOrEqual(1);
	expect(Math.abs(middleOf(box) - middleOf(hint))).toBeLessThanOrEqual(1);
	expect(getComputedStyle(field).outlineStyle).toBe('none');
}

export async function expectNoSearchBarInTopBar(world: ExercisesPageWorld) {
	await expect.element(searchBar(world)).toBeVisible();
	expect(topAppBar(world).contains(searchBar(world).element())).toBe(false);
}

export async function expectSearchGrowth() {
	const motions = () =>
		motionsStarted(({ target }) =>
			target.matches('[role=dialog][aria-label="Search Exercises"]')
		).map(({ props, easing, ms }) => ({ props, easing, ms }));
	await expect.poll(motions).toContainEqual({
		props: ['clipPath'],
		easing: 'cubic-bezier(0.27, 1.06, 0.18, 1)',
		ms: 350
	});
	await expect.poll(motions).toContainEqual({
		props: ['backgroundColor'],
		easing: 'cubic-bezier(0.34, 0.8, 0.34, 1)',
		ms: 200
	});
}

export async function expectMutedCountLine(world: ExercisesPageWorld) {
	await expect.element(countLine(world)).toBeVisible();
	const line = countLine(world).element() as HTMLElement;
	expect(line.innerText).toMatch(/^\d+ Exercises?$/);
	expect(colorOf(line)).toBe(colorOfToken('--muted'));
	expect(getComputedStyle(line).fontFamily).toBe(
		getComputedStyle(main(world).element()).fontFamily
	);
}

export async function expectSameTextColour(world: ExercisesPageWorld, name: string, other: string) {
	await expect.element(hubLink(world, name)).toBeVisible();
	expect(colorOf(hubLink(world, name).element())).toBe(colorOf(hubLink(world, other).element()));
}
