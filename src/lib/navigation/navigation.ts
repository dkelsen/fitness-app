import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';

import { destination, destinationOf, type Page } from './destinations.js';

export type { Page };

export type Sheet =
	| 'signout'
	| 'denied'
	| 'search'
	| 'exercise-add'
	| 'exercise-edit'
	| 'exercise-muscles'
	| 'exercise-menu'
	| 'save-failed'
	| `row-menu:${string}`
	| 'discard';

function levelOf(pathname: string): number {
	return pathname.split('/').filter(Boolean).length;
}

function traverse(delta: number): Promise<void> {
	return new Promise((resolve) => {
		addEventListener('popstate', () => resolve(), { once: true });
		history.go(delta);
	});
}

let openedAt: URL | undefined;

export function startAtHome(): void {
	if (history.state !== null || levelOf(location.pathname) === 0) return;
	openedAt = new URL(location.href);
	history.replaceState(null, '', resolve('/'));
}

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

async function replaceInNextTaskForFirefox(url: string): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve));
	location.replace(url);
}

export async function leaveAppFor(url: string): Promise<void> {
	const steps = openSheets().length + levelOf(page.url.pathname);
	if (steps === 0) return location.replace(url);
	await traverse(-steps);
	await replaceInNextTaskForFirefox(url);
}

export function currentPage(): Page {
	return destinationOf(page.url.pathname).id;
}

function openSheets(): Sheet[] {
	return page.state.sheets ?? [];
}

export function openSheetName(): Sheet | undefined {
	return openSheets().at(-1);
}

export function isSheetOpen(name: Sheet): boolean {
	return openSheets().includes(name);
}

async function pushSheets(sheets: Sheet[]): Promise<void> {
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- the current page needs no resolving
	await goto('', { state: { sheets }, shallow: true });
}

export async function openSheet(name: Sheet): Promise<void> {
	if (openSheetName() === name) return;
	await pushSheets([...openSheets(), name]);
}

export async function closeSheet(): Promise<void> {
	if (openSheets().length) await traverse(-1);
}

export async function closeSheetsFrom(name: Sheet): Promise<void> {
	const at = openSheets().indexOf(name);
	if (at >= 0) await traverse(at - openSheets().length);
}

export async function reopenWithConfirm(name: Sheet, confirm: Sheet): Promise<void> {
	const below = openSheets();
	await pushSheets([...below, name]);
	await pushSheets([...below, name, confirm]);
}

let cameByMenu: string | undefined;

export function cameByMenuTo(pathname: string): boolean {
	const came = cameByMenu === pathname;
	cameByMenu = undefined;
	return came;
}

export async function goToPage(name: Page): Promise<void> {
	const target = destination(name).href;
	const level = levelOf(target);
	const pageLevel = levelOf(page.url.pathname);
	const steps = openSheets().length + Math.max(0, pageLevel - level);
	if (steps > 0) {
		cameByMenu = target;
		await traverse(-steps);
	}
	if (location.pathname === target) return;
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- destinations hold resolved paths
	await goto(target, { replace: pageLevel >= level });
}

export function resetNavigation(): void {
	openedAt = undefined;
	cameByMenu = undefined;
}
