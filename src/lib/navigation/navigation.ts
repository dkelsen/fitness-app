/*
 * The app's history model. Every move between pages and every sheet goes through here,
 * so the browser's back (the Android back gesture) always follows the same rules:
 *
 * - Home is the root (level 0). The other menu pages (Programs, Exercises, History,
 *   Settings) sit one level above it (level 1).
 * - Picking a page in the menu replaces level 1, so back from any of them lands on Home.
 * - Deeper pages push one entry per level: /programs/a/b is level 3. Reach them with
 *   ordinary links (SvelteKit pushes an entry for each).
 * - A sheet, a dialog or a menu pushes one entry on top of its page, so back closes it.
 *   One can open on top of another (a sheet over a full-screen dialog): each has its own
 *   entry, and back closes the topmost first.
 * - Home is always the app's first history entry, so back from Home leaves the app.
 *   When the app opens at another page (a link, a missing page, or the return from
 *   Google's sign-in), it first puts Home and each level between under that page (see
 *   startAtHome).
 *
 * A page's level is the number of segments in its path. The open surfaces live in
 * `page.state.sheets`, the topmost last.
 */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';

export type Page = 'home' | 'programs' | 'exercises' | 'history' | 'settings';

/**
 * The temporary surfaces: the sign-out and sign-in denied messages on Settings, focused
 * search on the Exercises pages, the add
 * and edit dialogs for an Exercise with their Muscle sheet and their "Discard changes?"
 * confirm, the ⋮ menu on an Exercise's page, and the ⋮ menu on a list row
 * (`row-menu:` and the row's id). The dev-only component gallery names its examples
 * `gallery:` and the example.
 */
export type Sheet =
	| 'signout'
	| 'denied'
	| 'search'
	| 'exercise-add'
	| 'exercise-edit'
	| 'exercise-muscles'
	| 'exercise-menu'
	| `row-menu:${string}`
	| `gallery:${string}`
	| 'discard';

export const pages: Record<Page, { title: string; path: string }> = {
	home: { title: 'Home', path: resolve('/') },
	programs: { title: 'Programs', path: resolve('/programs') },
	exercises: { title: 'Exercises', path: resolve('/exercises') },
	history: { title: 'History', path: resolve('/history') },
	settings: { title: 'Settings', path: resolve('/settings') }
};

function levelOf(pathname: string): number {
	return pathname.split('/').filter(Boolean).length;
}

/** Moves through history and resolves once the browser has landed on the new entry. */
function traverse(delta: number): Promise<void> {
	return new Promise((resolve) => {
		addEventListener('popstate', () => resolve(), { once: true });
		history.go(delta);
	});
}

/** The page the app opened at, until climbToOpenedPage goes there from Home. */
let openedAt: URL | undefined;

/**
 * Runs once, before the app starts (src/hooks.client.ts). A new history entry has no
 * state; a reload or a back into the app keeps its state and its entries below. When the
 * app opens on a new entry at any page but Home (a missing page too), the app starts on
 * Home instead, and climbToOpenedPage then goes up to the page.
 */
export function startAtHome(): void {
	if (history.state !== null || levelOf(location.pathname) === 0) return;
	openedAt = new URL(location.href);
	// Before the app starts, so the router takes this entry as Home's.
	history.replaceState(null, '', resolve('/'));
}

/**
 * Goes from Home up to the page the app opened at, pushing one entry for each level, as
 * if the owner had walked there. Does nothing when the app opened at Home. Called once
 * the root layout is mounted.
 */
export async function climbToOpenedPage(): Promise<void> {
	if (!openedAt) return;
	const target = openedAt;
	openedAt = undefined;
	const segments = target.pathname.split('/').filter(Boolean);
	for (let level = 1; level < segments.length; level++) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- a prefix of the app's own URL
		await goto(`/${segments.slice(0, level).join('/')}`);
	}
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- the URL the app opened at
	await goto(target.pathname + target.search + target.hash);
}

/**
 * Leaves the app for another site, such as Google's sign-in page, from Home's entry. The
 * other site takes Home's place in history, so the app that comes back opens with a
 * fresh history and back from it does not return to the other site.
 */
export async function leaveAppFor(url: string): Promise<void> {
	const steps = openSheets().length + levelOf(page.url.pathname);
	if (steps > 0) {
		await traverse(-steps);
		// Firefox adds a new entry instead of replacing one when the replace starts in the
		// same task as the back, so start it in the next one.
		await new Promise((resolve) => setTimeout(resolve));
	}
	location.replace(url);
}

/** The menu page the current page is, or is under. */
export function currentPage(): Page {
	const first = page.url.pathname.split('/').filter(Boolean)[0] ?? 'home';
	return first in pages ? (first as Page) : 'home';
}

/** The open surfaces, the topmost last. */
function openSheets(): Sheet[] {
	return page.state.sheets ?? [];
}

/** The topmost open sheet, if any. */
export function openSheetName(): Sheet | undefined {
	return openSheets().at(-1);
}

/** Whether `name` is open, on top or under another sheet. */
export function isSheetOpen(name: Sheet): boolean {
	return openSheets().includes(name);
}

/** Pushes one history entry with `sheets` open on the current page. */
async function pushSheets(sheets: Sheet[]): Promise<void> {
	// An empty URL keeps the current page; only the state changes.
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- the current page needs no resolving
	await goto('', { state: { sheets }, shallow: true });
}

/** Opens a sheet on top of the current page and any open sheet. Back closes it. */
export async function openSheet(name: Sheet): Promise<void> {
	if (openSheetName() === name) return;
	await pushSheets([...openSheets(), name]);
}

/** Closes the topmost sheet, as back would. */
export async function closeSheet(): Promise<void> {
	if (openSheets().length) await traverse(-1);
}

/** Closes `name` and every sheet on top of it. */
export async function closeSheetsFrom(name: Sheet): Promise<void> {
	const at = openSheets().indexOf(name);
	if (at >= 0) await traverse(at - openSheets().length);
}

/**
 * Opens `name` again with `confirm` on top, as two entries, so back from the confirm
 * returns to `name`. For a dialog that back closed while it had unsaved changes.
 */
export async function reopenWithConfirm(name: Sheet, confirm: Sheet): Promise<void> {
	const below = openSheets();
	await pushSheets([...below, name]);
	await pushSheets([...below, name, confirm]);
}

/** The menu page goToPage went back to, until that page asks (cameByMenuTo). */
let cameByMenu: string | undefined;

/**
 * Whether the app landed on `pathname` by going back to it from the menu, not by Back. Asks
 * once: the answer is cleared. A page that reopens a surface on Back (search after a result)
 * uses it to show its first state instead, as a menu pick should.
 */
export function cameByMenuTo(pathname: string): boolean {
	const came = cameByMenu === pathname;
	cameByMenu = undefined;
	return came;
}

/**
 * Goes to a menu page. Any open sheet closes and any deeper pages are left. Picking the
 * page you are already on adds no history entry.
 */
export async function goToPage(name: Page): Promise<void> {
	const target = pages[name].path;
	const level = levelOf(target);
	const pageLevel = levelOf(page.url.pathname);
	// Always leave the sheets' entries by going back: replacing it confuses SvelteKit, which
	// then treats a later back onto the page below as a shallow (state-only) change.
	const steps = openSheets().length + Math.max(0, pageLevel - level);
	if (steps > 0) {
		cameByMenu = target;
		await traverse(-steps);
	}
	if (location.pathname === target) return;
	// On Home, push the page. At level 1, replace it.
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- `pages` holds resolved paths
	await goto(target, { replace: pageLevel >= level });
}
