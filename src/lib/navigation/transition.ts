/**
 * The motion between two pages (motion-and-transitions.md rules 2 and 4):
 * - `fade`: a fade through, when the top-level destination changes, or between two pages
 *   at the same level of one destination.
 * - `forward`: one level deeper under the same destination; the new page slides in from
 *   the right with a fade.
 * - `back`: one level up; the old page slides out to the right with a fade.
 * The root layout runs it as a view transition on the page area (`#page-scroll`). The
 * navigation bar does not move. Sheets and dialogs are no page change and run none.
 */
import type { onNavigate } from '$app/navigation';
import { destinationOf } from './destinations.js';

/** What SvelteKit passes to an onNavigate callback. */
type OnNavigate = Parameters<Parameters<typeof onNavigate>[0]>[0];

export type PageTransition = 'fade' | 'forward' | 'back';

/** Counts the transitions, so an older one that ends keeps the newer one's motion. */
let runs = 0;

function levelOf(pathname: string): number {
	return pathname.split('/').filter(Boolean).length;
}

/** The transition from the page at `from` to the page at `to`; none when it stays. */
export function pageTransition(from: string, to: string): PageTransition | undefined {
	if (from === to) return undefined;
	if (destinationOf(from).id !== destinationOf(to).id) return 'fade';
	const change = levelOf(to) - levelOf(from);
	if (change > 0) return 'forward';
	if (change < 0) return 'back';
	return 'fade';
}

/**
 * For SvelteKit's onNavigate: runs the page change as a view transition, where the
 * browser has them. `data-transition` on <html> tells global.css which motion to play.
 * With reduced motion, global.css plays a short fade for all three.
 */
export function transitionPage(navigation: OnNavigate): Promise<void> | undefined {
	if (!document.startViewTransition || !navigation.from || !navigation.to) return;
	const kind = pageTransition(navigation.from.url.pathname, navigation.to.url.pathname);
	if (!kind) return;
	const root = document.documentElement;
	const run = ++runs;
	return new Promise((resolve) => {
		root.dataset.transition = kind;
		const transition = document.startViewTransition(async () => {
			resolve();
			// A navigation that fails or is cancelled just ends the transition.
			await navigation.complete.catch(() => {});
		});
		// A newer page change skips this transition; it is no error.
		transition.ready.catch(() => {});
		void transition.finished.finally(() => {
			if (run === runs) delete root.dataset.transition;
		});
	});
}
