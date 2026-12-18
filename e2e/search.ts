import type { Page } from '@playwright/test';

export const searchBar = (page: Page) =>
	page.getByRole('button', { name: 'Search Exercises', exact: true });

export const searchView = (page: Page) =>
	page.getByRole('dialog', { name: 'Search Exercises', exact: true });

export const searchField = (page: Page) =>
	searchView(page).getByRole('searchbox', { name: 'Search Exercises', exact: true });

export async function searchFor(page: Page, text: string) {
	if (!(await searchView(page).isVisible())) await searchBar(page).click();
	await searchField(page).fill(text);
}

export const closeSearch = (page: Page) =>
	searchView(page).getByRole('button', { name: 'Back', exact: true }).click();

export const addFromSearch = (page: Page, name?: string) =>
	searchView(page).getByRole(
		'button',
		name === undefined ? { name: /^Add “.*”$/ } : { name: `Add “${name}”`, exact: true }
	);

export const addFab = (page: Page) =>
	page.getByRole('button', { name: 'Add Exercise', exact: true });
