import type { onNavigate } from '$app/navigation';
import { muscleGroupOfSlug } from '#lib/exercises/muscles.js';
import { destinationOf, segmentsOf } from './destinations.js';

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

function isProgramPage(segments: string[]): boolean {
	const [top, page] = segments;
	return segments.length === 2 && top === 'programs' && page !== 'archived';
}

function levelOf(pathname: string): number {
	const segments = segmentsOf(pathname);
	const belowItsList = isExercisePage(segments) || isProgramPage(segments) ? 1 : 0;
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

function newPageMotionsEnd(): Promise<unknown> {
	const motions = document.getElementById('page-scroll')?.getAnimations() ?? [];
	return Promise.allSettled(motions.map((motion) => motion.finished));
}

export function transitionPage(navigation: OnNavigate): Promise<void> | undefined {
	if (!document.startViewTransition || !navigation.from || !navigation.to) return;
	const page = pageTransition(navigation.from.url.pathname, navigation.to.url.pathname);
	if (!page) return;
	const kind = document.querySelector('[data-full-screen]') ? 'dialog' : page;
	const root = document.documentElement;
	const run = ++runs;
	return new Promise((resolve) => {
		root.dataset.transition = kind;
		delete root.dataset.pageIn;
		const transition = document.startViewTransition(async () => {
			resolve();
			await navigation.complete.catch(() => {});
			if (run === runs) root.dataset.pageIn = kind;
		});
		transition.ready.catch(() => {});
		void transition.finished.finally(async () => {
			await newPageMotionsEnd();
			if (run !== runs) return;
			delete root.dataset.transition;
			delete root.dataset.pageIn;
		});
	});
}
