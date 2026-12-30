import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { closeSnackbar } from '../snackbar/snackbar.svelte.js';
import { useFullMotion } from '../testing/full-motion.js';
import {
	atMoments,
	changePage,
	changePageWithUndo,
	finished,
	openShellPage,
	openStagePage,
	pageMotions,
	slideOf,
	transitionOf
} from '../testing/page-transition-screen.js';

let shellPage: HTMLElement | undefined;

afterEach(() => {
	shellPage?.remove();
	shellPage = undefined;
	closeSnackbar();
	delete document.documentElement.dataset.transition;
});

async function onShellPage() {
	await useFullMotion();
	shellPage = openShellPage();
	return shellPage;
}

async function fadesOutBeforeIn(way: string) {
	const livePage = await onShellPage();
	const ended: string[] = [];
	const cut: string[] = [];
	livePage.addEventListener('animationend', (event) => ended.push(event.animationName));
	livePage.addEventListener('animationcancel', (event) => cut.push(event.animationName));

	await changePage(transitionOf(way), () => (livePage.textContent = 'New page'));
	const fades = pageMotions(livePage)
		.map((motion) => motion.effect as KeyframeEffect)
		.filter((effect) => effect.getKeyframes().some((frame) => 'opacity' in frame))
		.map((effect) => {
			const timing = effect.getComputedTiming();
			const delay = Number(timing.delay ?? 0);
			return {
				page: effect.pseudoElement?.includes('old') ? 'old' : 'new',
				start: delay,
				end: delay + Number(timing.activeDuration)
			};
		});
	await finished();

	const out = fades.find((fade) => fade.page === 'old');
	const fadeIn = fades.find((fade) => fade.page === 'new');
	expect(out, 'old page fades').toBeTruthy();
	expect(fadeIn, 'new page fades').toBeTruthy();
	expect(fadeIn!.start).toBeGreaterThanOrEqual(out!.end);
	expect(cut, 'motions cut short').toEqual([]);
	expect(ended).toContain('page-fade-in');
}

it('Going <way>, the old page has faded out before the new page starts to fade in | forward |', () =>
	fadesOutBeforeIn('forward'));

it('Going <way>, the old page has faded out before the new page starts to fade in | back |', () =>
	fadesOutBeforeIn('back'));

it('Going <way>, the old page has faded out before the new page starts to fade in | fade |', () =>
	fadesOutBeforeIn('fade'));

async function movesSmoothly(way: string, start: number) {
	const livePage = await onShellPage();

	await changePage(transitionOf(way));

	const slide = slideOf(livePage);
	expect(slide, 'the new page slides').toBeTruthy();
	slide!.pause();
	const duration = Number(slide!.effect!.getComputedTiming().activeDuration);
	const offsets = [0.1, 0.25, 0.5].map((part) => {
		slide!.currentTime = duration * part;
		return Math.abs(parseFloat(getComputedStyle(livePage).left));
	});
	slide!.play();
	await finished();
	for (const offset of offsets) {
		expect(offset).toBeGreaterThan(0);
		expect(offset).toBeLessThan(Math.abs(start));
	}
	expect(offsets).toEqual([...offsets].sort((a, b) => b - a));
}

it('Going <way>, the new page moves smoothly from <start> px to its place | forward | 30 |', () =>
	movesSmoothly('forward', 30));

it('Going <way>, the new page moves smoothly from <start> px to its place | back | -30 |', () =>
	movesSmoothly('back', -30));

const nothing = () => {};

async function onStagePage() {
	await useFullMotion();
	await openStagePage({ onedit: nothing, ondelete: nothing });
	await expect.element(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
}

it('While a new page slides in, the app is no wider than the screen', async () => {
	await onStagePage();

	await changePage('forward');

	const root = document.documentElement;
	const widths = { app: root.scrollWidth, screen: root.clientWidth };
	await finished();
	expect(widths.app).toBeLessThanOrEqual(widths.screen);
});

function slideMoments(livePage: HTMLElement, mover: Element) {
	const slide = slideOf(livePage);
	expect(slide, 'the new page slides').toBeTruthy();
	const duration = Number(slide!.effect!.getComputedTiming().activeDuration);
	return atMoments(
		[0.1, 0.25, 0.5].map((part) => duration * part),
		() => ({
			pageOffset: parseFloat(getComputedStyle(livePage).left),
			x: mover.getBoundingClientRect().x
		})
	);
}

async function fabMovesWithPage(way: string, start: number) {
	await useFullMotion();
	await openStagePage({ onedit: nothing, ondelete: nothing, onadd: nothing });
	const add = page.getByRole('button', { name: 'Add Exercise' });
	await expect.element(add).toBeVisible();
	const rest = add.element().getBoundingClientRect().x;

	await changePage(transitionOf(way));

	const livePage = document.getElementById('page-scroll')!;
	const gaps = slideMoments(livePage, add.element()).map(({ pageOffset, x }) => ({
		pageOffset,
		fabOffset: x - rest
	}));
	await finished();
	for (const { pageOffset, fabOffset } of gaps) {
		expect(Math.sign(fabOffset), 'the FAB moves the way its page moves').toBe(Math.sign(start));
		expect(fabOffset).toBeCloseTo(pageOffset, 0);
	}
}

it("Going <way>, the new page's FAB moves with its page from <start> px to its place | forward | 30 |", () =>
	fabMovesWithPage('forward', 30));

it("Going <way>, the new page's FAB moves with its page from <start> px to its place | back | -30 |", () =>
	fabMovesWithPage('back', -30));

async function snackbarMovesWithPage(way: string, start: number) {
	await onStagePage();

	await changePageWithUndo(transitionOf(way));

	const livePage = document.getElementById('page-scroll')!;
	const snackbar = page.getByRole('status').element().firstElementChild!;
	const moments = slideMoments(livePage, snackbar);
	await finished();
	const rest = snackbar.getBoundingClientRect().x;
	for (const { pageOffset, x } of moments) {
		expect(Math.sign(x - rest), 'the snackbar moves the way its page moves').toBe(Math.sign(start));
		expect(x - rest).toBeCloseTo(pageOffset, 0);
	}
}

it("Going <way>, the new page's snackbar moves with its page from <start> px to its place | forward | 30 |", () =>
	snackbarMovesWithPage('forward', 30));

it("Going <way>, the new page's snackbar moves with its page from <start> px to its place | back | -30 |", () =>
	snackbarMovesWithPage('back', -30));

const screenMotions = () =>
	document
		.getAnimations()
		.map((motion) => (motion.effect as KeyframeEffect).pseudoElement)
		.filter((pseudo): pseudo is string => !!pseudo);

it('A page change under a closing full-screen dialog keeps it above the bottom navigation bar, and the new page still slides in', async () => {
	await useFullMotion();
	const livePage = document.createElement('div');
	shellPage = livePage;
	livePage.id = 'page-scroll';
	const dialog = document.createElement('div');
	dialog.setAttribute('role', 'dialog');
	dialog.style.cssText = 'position: fixed; inset: 0; z-index: 8; background: black;';
	dialog.textContent = 'Add Exercise';
	livePage.append(dialog);
	const nav = document.createElement('nav');
	nav.innerHTML = '<span style="position: relative; display: block; height: 32px">Home</span>';
	document.body.append(livePage, nav);

	let onTop: string | undefined;
	const start = document.startViewTransition.bind(document);
	document.startViewTransition = ((update: ViewTransitionUpdateCallback) => {
		const pill = document.querySelector('nav span')!.getBoundingClientRect();
		const hit = document.elementFromPoint(pill.left + 4, pill.top + 4);
		onTop = hit?.closest('nav') ? 'nav' : (hit?.getAttribute('role') ?? hit?.tagName);
		return start(update);
	}) as typeof document.startViewTransition;
	try {
		await changePage('forward', () => (livePage.textContent = 'Stage Squat'));
	} finally {
		document.startViewTransition = start;
	}
	const ended = screenMotions();
	nav.remove();

	expect(onTop, 'on top of the bar').toBe('dialog');
	expect(ended).toContain('::view-transition-old(page)');
	expect(slideOf(livePage), 'new page slides').toBeTruthy();
	await finished();
});
