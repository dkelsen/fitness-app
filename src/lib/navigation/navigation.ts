import { goto, preloadCode } from '$app/navigation';
import { match, resolve } from '$app/paths';
import { page } from '$app/state';

import { entryUrl, go, isNewEntry, leaveFor, replaceEntry } from './browser-history.js';
import { destination, destinationOf, segmentsOf, type Page } from './destinations.js';

export type { Page };

export type Sheet =
	| 'signout'
	| 'denied'
	| 'search'
	| 'exercise-add'
	| 'exercise-edit'
	| 'exercise-muscles'
	| 'exercise-menu'
	| 'program-add'
	| 'program-edit'
	| 'program-rename'
	| 'cycle-start'
	| 'cycle-end'
	| 'log-set'
	| 'exercise-note'
	| 'exercise-note-edit'
	| 'session-note'
	| 'session-note-edit'
	| 'last-note'
	| 'finish'
	| 'swap-choice'
	| 'workout-day-name'
	| 'prescription-edit'
	| 'exercise-picker'
	| 'exercise-picker-group'
	| 'exercise-picker-search'
	| 'save-failed'
	| 'problem'
	| `row-menu:${string}`
	| 'discard';

function levelOf(pathname: string): number {
	return segmentsOf(pathname).length;
}

let openedAt: URL | undefined;

export function startAtHome(): void {
	const url = entryUrl();
	if (!isNewEntry() || levelOf(url.pathname) === 0) return;
	openedAt = url;
	replaceEntry(resolve('/'));
}

export async function climbToOpenedPage(): Promise<void> {
	if (!openedAt) return;
	const target = openedAt;
	openedAt = undefined;
	const segments = segmentsOf(target.pathname);
	for (let level = 1; level < segments.length; level++) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- a prefix of the app's own URL
		await goto(`/${segments.slice(0, level).join('/')}`);
	}
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- the URL the app opened at
	await goto(target.pathname + target.search + target.hash);
}

async function replaceInNextTaskForFirefox(url: string): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve));
	leaveFor(url);
}

export async function leaveAppFor(url: string): Promise<void> {
	if (stepsTo(0) === 0) return leaveFor(url);
	await climbTo(0);
	await replaceInNextTaskForFirefox(url);
}

export function currentPage(): Page {
	return destinationOf(page.url.pathname).id;
}

function openSheets(): Sheet[] {
	return page.state.sheets ?? [];
}

function sheetsOfEntry(): Sheet[] {
	return page.url.href === entryUrl().href ? openSheets() : [];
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

let pending: Promise<void> = Promise.resolve();

function inTurn(step: () => Promise<void>): Promise<void> {
	const run = pending.then(step);
	pending = run.catch(() => {});
	return run;
}

export function openSheet(name: Sheet): Promise<void> {
	return inTurn(async () => {
		if (openSheetName() === name) return;
		await pushSheets([...openSheets(), name]);
	});
}

export function closeSheet(): Promise<void> {
	return inTurn(async () => {
		if (sheetsOfEntry().length) await go(-1);
	});
}

export function closeSheetIfOnTop(name: Sheet): Promise<void> {
	return inTurn(async () => {
		if (sheetsOfEntry().at(-1) === name) await go(-1);
	});
}

export function closeSheetsFrom(name: Sheet): Promise<void> {
	return inTurn(async () => {
		const open = sheetsOfEntry();
		const at = open.indexOf(name);
		if (at >= 0) await go(at - open.length);
	});
}

export function closeEmptySheets(hasContent: Partial<Record<Sheet, boolean>>): void {
	const empty = openSheets().find((name) => hasContent[name] === false);
	if (empty) void closeSheetsFrom(empty);
}

export function reopenWithConfirm(name: Sheet, confirm: Sheet): Promise<void> {
	return inTurn(async () => {
		const below = openSheets();
		await pushSheets([...below, name]);
		await pushSheets([...below, name, confirm]);
	});
}

function stepsTo(level: number): number {
	return sheetsOfEntry().length + Math.max(0, levelOf(entryUrl().pathname) - level);
}

async function climbTo(level: number): Promise<void> {
	const steps = stepsTo(level);
	if (steps > 0) await go(-steps);
	while (levelOf(entryUrl().pathname) > level) await go(-1);
}

let cameByMenu: string | undefined;
let passing = false;

export function cameByMenuTo(pathname: string): boolean {
	if (cameByMenu !== pathname && passing) return true;
	const came = cameByMenu === pathname;
	cameByMenu = undefined;
	return came;
}

export function isPassingPages(): boolean {
	return passing;
}

async function loadCodeOf(url: string): Promise<void> {
	const route = await match(new URL(url, entryUrl()));
	if (route) await preloadCode(route.id);
}

async function stayedWhileLoading(url: string): Promise<boolean> {
	const from = entryUrl().href;
	await loadCodeOf(url).catch(() => {});
	return entryUrl().href === from;
}

function passPages(leave: () => Promise<void>): Promise<void> {
	return inTurn(async () => {
		passing = true;
		try {
			await leave();
		} finally {
			passing = false;
		}
	});
}

export function goToPage(name: Page): Promise<void> {
	return passPages(async () => {
		const target = destination(name).href;
		const level = levelOf(target);
		const pageLevel = levelOf(entryUrl().pathname);
		if (stepsTo(level) > 0) cameByMenu = target;
		await climbTo(level);
		if (entryUrl().pathname === target) return;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- destinations hold resolved paths
		await goto(target, { replace: pageLevel >= level });
	});
}

export function openAboveHome(url: string): Promise<void> {
	return passPages(async () => {
		if (!(await stayedWhileLoading(url))) return;
		const level = levelOf(entryUrl().pathname);
		await climbTo(1);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolved the path
		await goto(url, { replace: level > 0 });
	});
}

export function openAfreshAboveHome(url: string): Promise<void> {
	return passPages(async () => {
		if (!(await stayedWhileLoading(url))) return;
		const samePage = entryUrl().pathname === new URL(url, entryUrl()).pathname;
		await climbTo(0);
		if (samePage) await goto(resolve('/'), { replace: true });
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolved the path
		await goto(url);
	});
}

export function resetNavigation(): void {
	openedAt = undefined;
	cameByMenu = undefined;
	passing = false;
	pending = Promise.resolve();
}
