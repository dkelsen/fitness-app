import type { Page } from '@playwright/test';

/** The search bar on an Exercises page. A tap opens search. */
export const searchBar = (page: Page) =>
	page.getByRole('button', { name: 'Search Exercises', exact: true });

/** Focused search: the full-screen view with the field and the results. */
export const searchView = (page: Page) =>
	page.getByRole('dialog', { name: 'Search Exercises', exact: true });

/** The text field in focused search. */
export const searchField = (page: Page) =>
	searchView(page).getByRole('searchbox', { name: 'Search Exercises', exact: true });

/** Opens search from the search bar, unless it is open already, and types `text`. */
export async function searchFor(page: Page, text: string) {
	if (!(await searchView(page).isVisible())) await searchBar(page).click();
	await searchField(page).fill(text);
}

/** Closes search with its ← (Back). */
export const closeSearch = (page: Page) =>
	searchView(page).getByRole('button', { name: 'Back', exact: true }).click();

/** "Add “…”" in search, for `name`, or for any name. */
export const addFromSearch = (page: Page, name?: string) =>
	searchView(page).getByRole(
		'button',
		name === undefined ? { name: /^Add “.*”$/ } : { name: `Add “${name}”`, exact: true }
	);

/** The FAB that adds an Exercise. */
export const addFab = (page: Page) =>
	page.getByRole('button', { name: 'Add Exercise', exact: true });
