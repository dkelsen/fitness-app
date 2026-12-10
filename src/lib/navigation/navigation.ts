/*
 * The app's history model. Every move between pages and every sheet goes through here,
 * so the browser's back (the Android back gesture) always follows the same rules:
 *
 * - Today is the root (level 0). The sections sit one level above it (level 1).
 * - Picking a section replaces level 1, so back from any section lands on Today.
 * - Deeper pages push one entry per level: /programs/a/b is level 3. Reach them with
 *   ordinary links (SvelteKit pushes an entry for each).
 * - A sheet pushes one entry on top of its page, so back closes it.
 *
 * A page's level is the number of segments in its path. A sheet lives in `page.state`.
 */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';

export type Section = 'today' | 'programs' | 'exercises' | 'history' | 'settings';

export const sections: Record<Section, { title: string; path: string }> = {
	today: { title: 'Today', path: resolve('/') },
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

/** The section the current page belongs to. */
export function currentSection(): Section {
	const first = page.url.pathname.split('/').filter(Boolean)[0] ?? 'today';
	return first in sections ? (first as Section) : 'today';
}

/** The sheet that is open, if any. */
export function openSheetName(): string | undefined {
	return page.state.sheet;
}

/** Opens a sheet on top of the current page. Back closes it. */
export async function openSheet(name: string): Promise<void> {
	if (page.state.sheet === name) return;
	// An empty URL keeps the current page; only the state changes.
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- the current page needs no resolving
	await goto('', { state: { sheet: name }, shallow: true });
}

/** Closes the open sheet, as back would. */
export async function closeSheet(): Promise<void> {
	if (page.state.sheet) await traverse(-1);
}

/**
 * Goes to the top of a section. Any open sheet closes and any deeper pages are left.
 * Picking the section you are already at the top of adds no history entry.
 */
export async function goToSection(section: Section): Promise<void> {
	const target = sections[section].path;
	const level = levelOf(target);
	const pageLevel = levelOf(page.url.pathname);
	// Always leave the sheet's entry by going back: replacing it confuses SvelteKit, which
	// then treats a later back onto the page below as a shallow (state-only) change.
	const steps = (page.state.sheet ? 1 : 0) + Math.max(0, pageLevel - level);
	if (steps > 0) await traverse(-steps);
	if (location.pathname === target) return;
	// On Today, push the section. At the section level, replace it.
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- `sections` holds resolved paths
	await goto(target, { replace: pageLevel >= level });
}
