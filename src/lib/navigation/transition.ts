import type { onNavigate } from '$app/navigation';
import { muscleGroupOfSlug } from '#lib/exercises/muscles.js';
import { destinationOf } from './destinations.js';

type OnNavigate = Parameters<Parameters<typeof onNavigate>[0]>[0];

export type PageTransition = 'fade' | 'forward' | 'back';

let runs = 0;

const EXERCISE_LISTS = ['all', 'added', 'archived'];

function isExercisePage(segments: string[]): boolean {
	const [top, page] = segments;
	return (
		segments.length === 2 &&
		top === 'exercises' &&
		!EXERCISE_LISTS.includes(page) &&
		!muscleGroupOfSlug(page)
	);
}

function levelOf(pathname: string): number {
	const segments = pathname.split('/').filter(Boolean);
	const belowItsList = isExercisePage(segments) ? 1 : 0;
	return segments.length + belowItsList;
}

export function pageTransition(from: string, to: string): PageTransition | undefined {
	if (from === to) return undefined;
	if (destinationOf(from).id !== destinationOf(to).id) return 'fade';
	const change = levelOf(to) - levelOf(from);
	if (change > 0) return 'forward';
	if (change < 0) return 'back';
	return 'fade';
}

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
			await navigation.complete.catch(() => {});
		});
		transition.ready.catch(() => {});
		void transition.finished.finally(() => {
			if (run === runs) delete root.dataset.transition;
		});
	});
}
