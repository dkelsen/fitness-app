import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { type PageTransition, transitionPage } from '../navigation/transition.js';
import { showSnackbar } from '../snackbar/snackbar.svelte.js';

export function openShellPage(): HTMLElement {
	const shellPage = document.createElement('div');
	shellPage.id = 'page-scroll';
	shellPage.textContent = 'Old page';
	document.body.append(shellPage);
	return shellPage;
}

export async function openStagePage(handlers: {
	onedit: () => void;
	ondelete: () => void;
	onadd?: () => void;
}) {
	const { default: PageStage } = await import('./PageStage.svelte');
	await page.viewport(412, 915);
	await render(PageStage, handlers);
}

export const pageMotions = (livePage?: Element) =>
	document.getAnimations().filter((motion) => {
		const effect = motion.effect as KeyframeEffect;
		return effect.pseudoElement?.includes('(page)') || effect.target === livePage;
	});

const PATHS: Record<PageTransition, [string, string]> = {
	forward: ['/exercises/added', '/exercises/stage-squat'],
	back: ['/exercises/stage-squat', '/exercises/added'],
	fade: ['/exercises/added', '/progress']
};

export function transitionOf(way: string): PageTransition {
	if (!(way in PATHS)) throw new Error(`No page transition goes "${way}"`);
	return way as PageTransition;
}

export async function changePage(way: PageTransition, update: () => void = () => {}) {
	const [from, to] = PATHS[way].map((path) => ({ url: new URL(path, 'https://fitally.test') }));
	let done!: () => void;
	const complete = new Promise<void>((resolve) => (done = resolve));
	const navigation = { from, to, complete } as unknown as Parameters<typeof transitionPage>[0];
	await transitionPage(navigation);
	update();
	done();
	await expect.poll(() => pageMotions().length, { interval: 5 }).toBeGreaterThan(0);
}

export const changePageWithUndo = (way: PageTransition, run: () => void = () => {}) =>
	changePage(way, () =>
		showSnackbar({ text: 'Stage Squat deleted', action: { label: 'Undo', run } })
	);

export const finished = () =>
	expect.poll(() => document.documentElement.dataset.transition).toBeUndefined();

export const slideOf = (livePage: Element) =>
	pageMotions(livePage).find((motion) =>
		(motion.effect as KeyframeEffect).getKeyframes().some((frame) => 'left' in frame)
	);

const liveMotions = () =>
	document.getAnimations().filter((motion) => !(motion.effect as KeyframeEffect).pseudoElement);

export function atMoments<Seen>(times: number[], look: () => Seen): Seen[] {
	const motions = liveMotions();
	for (const motion of motions) motion.pause();
	const seen = times.map((time) => {
		for (const motion of motions) motion.currentTime = time;
		return look();
	});
	for (const motion of motions) motion.play();
	return seen;
}
