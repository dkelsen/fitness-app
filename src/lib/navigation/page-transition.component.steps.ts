import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';
import { closeSnackbar, showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { twoFrames } from '#lib/testing/measure.js';
import { type PageTransition, transitionPage } from './transition.js';

interface World {
	page: HTMLElement;
	edits: number;
	deletes: number;
	undos: number;
	fabRest: number;
	fades: { page: 'old' | 'new'; start: number; end: number }[];
	ended: string[];
	cut: string[];
	onTop?: string;
}

After(async (world: World) => {
	await Promise.resolve();
	world.page?.remove();
	closeSnackbar();
	delete document.documentElement.dataset.transition;
});

Given('a page in the shell', (world: World) => {
	world.page = document.createElement('div');
	world.page.id = 'page-scroll';
	world.page.textContent = 'Old page';
	document.body.append(world.page);
});

const pageMotions = (livePage?: Element) =>
	document.getAnimations().filter((motion) => {
		const effect = motion.effect as KeyframeEffect;
		return effect.pseudoElement?.includes('(page)') || effect.target === livePage;
	});

const PATHS: Record<PageTransition, [string, string]> = {
	forward: ['/exercises/added', '/exercises/stage-squat'],
	back: ['/exercises/stage-squat', '/exercises/added'],
	fade: ['/exercises/added', '/history']
};

function transitionOf(way: string): PageTransition {
	if (!(way in PATHS)) throw new Error(`No page transition goes "${way}"`);
	return way as PageTransition;
}

async function changePage(way: PageTransition, update: () => void = () => {}) {
	const [from, to] = PATHS[way].map((path) => ({ url: new URL(path, 'https://fitally.test') }));
	let done!: () => void;
	const complete = new Promise<void>((resolve) => (done = resolve));
	const navigation = { from, to, complete } as unknown as Parameters<typeof transitionPage>[0];
	await transitionPage(navigation);
	update();
	done();
	await expect.poll(() => pageMotions().length, { interval: 5 }).toBeGreaterThan(0);
}

const finished = () =>
	expect.poll(() => document.documentElement.dataset.transition).toBeUndefined();

When('the page changes going {word}', async (world: World, way: string) => {
	world.ended = [];
	world.cut = [];
	world.page.addEventListener('animationend', (event) => world.ended.push(event.animationName));
	world.page.addEventListener('animationcancel', (event) => world.cut.push(event.animationName));
	await changePage(transitionOf(way), () => (world.page.textContent = 'New page'));
	world.fades = pageMotions(world.page)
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
});

Then('the old page has faded out before the new page starts to fade in', (world: World) => {
	const out = world.fades.find((fade) => fade.page === 'old');
	const fadeIn = world.fades.find((fade) => fade.page === 'new');
	expect(out, 'old page fades').toBeTruthy();
	expect(fadeIn, 'new page fades').toBeTruthy();
	expect(fadeIn!.start).toBeGreaterThanOrEqual(out!.end);
});

When('the page starts to change going {word}', async (_world: World, way: string) => {
	await changePage(transitionOf(way));
});

const slideOf = (livePage: Element) =>
	pageMotions(livePage).find((motion) =>
		(motion.effect as KeyframeEffect).getKeyframes().some((frame) => 'left' in frame)
	);

Then(
	'the new page moves from {int} px towards 0 px with no jump',
	async (world: World, start: number) => {
		const slide = slideOf(world.page);
		expect(slide, 'the new page slides').toBeTruthy();
		slide!.pause();
		const duration = Number(slide!.effect!.getComputedTiming().activeDuration);
		const offsets = [0.1, 0.25, 0.5].map((part) => {
			slide!.currentTime = duration * part;
			return Math.abs(parseFloat(getComputedStyle(world.page).left));
		});
		slide!.play();
		await finished();
		for (const offset of offsets) {
			expect(offset).toBeGreaterThan(0);
			expect(offset).toBeLessThan(Math.abs(start));
		}
		expect(offsets).toEqual([...offsets].sort((a, b) => b - a));
	}
);

Then('the app is no wider than the screen', async () => {
	const root = document.documentElement;
	const widths = { app: root.scrollWidth, screen: root.clientWidth };
	await finished();
	expect(widths.app).toBeLessThanOrEqual(widths.screen);
});

Then("the new page's motions ran to their end", (world: World) => {
	expect(world.cut, 'motions cut short').toEqual([]);
	expect(world.ended).toContain('page-fade-in');
});

Given('a new page with Edit and Delete in its app bar', async (world: World) => {
	world.edits = 0;
	world.deletes = 0;
	const { default: PageStage } = await import('#lib/testing/PageStage.svelte');
	const { render } = await import('vitest-browser-svelte');
	await page.viewport(412, 915);
	await render(PageStage, { onedit: () => world.edits++, ondelete: () => world.deletes++ });
	await expect.element(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
});

const clickFromReleaseHasLanded = twoFrames;

async function slideInAndTouch(name: string, afterMs: number, holdMs: number) {
	await changePage('forward');
	await new Promise((resolve) => setTimeout(resolve, afterMs));
	await commands.tap(page.getByRole('button', { name, exact: true }).selector, holdMs);
	await finished();
	await clickFromReleaseHasLanded();
}

When(
	'the page slides in going forward, and {int} ms in the Owner taps {string} with a finger',
	(_world: World, ms: number, name: string) => slideInAndTouch(name, ms, 0)
);

When(
	'the page slides in going forward, and {int} ms in the Owner holds {string} with a finger for {int} ms',
	(_world: World, ms: number, name: string, holdMs: number) => slideInAndTouch(name, ms, holdMs)
);

When(
	'the page slides in going forward, and {int} ms in the Owner holds a finger for {int} ms where {string} will be',
	async (_world: World, ms: number, holdMs: number, name: string) => {
		const button = page.getByRole('button', { name, exact: true }).element();
		const place = button.getBoundingClientRect();
		await changePage('forward');
		await new Promise((resolve) => setTimeout(resolve, ms));
		await commands.tapAt(place.x + place.width / 2, place.y + place.height / 2, holdMs);
		await finished();
		await clickFromReleaseHasLanded();
	}
);

Then('Edit acted once', (world: World) => {
	expect(world.edits).toBe(1);
});

Then('Edit did not act', (world: World) => {
	expect(world.edits).toBe(0);
});

Then('Delete did not act', (world: World) => {
	expect(world.deletes).toBe(0);
});

When(
	'the page slides in going back with a snackbar with Undo, and {int} ms in the Owner taps {string} with a finger',
	async (world: World, ms: number, name: string) => {
		world.undos = 0;
		const undo = { label: 'Undo', run: () => world.undos++ };
		await changePage('back', () => showSnackbar({ text: 'Stage Squat deleted', action: undo }));
		await new Promise((resolve) => setTimeout(resolve, ms));
		await commands.tap(page.getByRole('button', { name, exact: true }).selector);
		await finished();
		await clickFromReleaseHasLanded();
	}
);

Then('Undo ran once', (world: World) => {
	expect(world.undos).toBe(1);
});

Given('a new page with a FAB', async (world: World) => {
	world.edits = 0;
	world.deletes = 0;
	const { default: PageStage } = await import('#lib/testing/PageStage.svelte');
	const { render } = await import('vitest-browser-svelte');
	await page.viewport(412, 915);
	await render(PageStage, { onedit: () => {}, ondelete: () => {}, onadd: () => {} });
	await expect.element(page.getByRole('button', { name: 'Add Exercise' })).toBeVisible();
	world.fabRest = page
		.getByRole('button', { name: 'Add Exercise' })
		.element()
		.getBoundingClientRect().x;
});

const liveMotions = () =>
	document.getAnimations().filter((motion) => !(motion.effect as KeyframeEffect).pseudoElement);

function atMoments<Seen>(times: number[], look: () => Seen): Seen[] {
	const motions = liveMotions();
	for (const motion of motions) motion.pause();
	const seen = times.map((time) => {
		for (const motion of motions) motion.currentTime = time;
		return look();
	});
	for (const motion of motions) motion.play();
	return seen;
}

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

Then(
	'the FAB moves with the new page from {int} px towards 0 px',
	async (world: World, start: number) => {
		const livePage = document.getElementById('page-scroll')!;
		const fab = page.getByRole('button', { name: 'Add Exercise' }).element();
		const gaps = slideMoments(livePage, fab).map(({ pageOffset, x }) => ({
			pageOffset,
			fabOffset: x - world.fabRest
		}));
		await finished();
		for (const { pageOffset, fabOffset } of gaps) {
			expect(Math.sign(fabOffset), 'the FAB moves the way its page moves').toBe(Math.sign(start));
			expect(fabOffset).toBeCloseTo(pageOffset, 0);
		}
	}
);

When(
	'the page starts to change going {word} with a snackbar with Undo',
	async (world: World, way: string) => {
		world.undos = 0;
		const undo = { label: 'Undo', run: () => world.undos++ };
		await changePage(transitionOf(way), () =>
			showSnackbar({ text: 'Stage Squat deleted', action: undo })
		);
	}
);

Then('{string} takes a tap only at moments it shows', async (_world: World, name: string) => {
	const button = page.getByRole('button', { name, exact: true }).element();
	const moments = atMoments([20, 50, 80, 150], () => {
		const box = button.getBoundingClientRect();
		const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
		return {
			takesTap: !!hit && button.contains(hit),
			shows: button.checkVisibility({ opacityProperty: true, visibilityProperty: true })
		};
	});
	await finished();
	expect(moments.filter((moment) => moment.takesTap && !moment.shows)).toEqual([]);
	expect(moments.at(-1), 'at 150 ms Undo shows').toEqual({ takesTap: true, shows: true });
});

Then(
	'the snackbar moves with the new page from {int} px towards 0 px',
	async (_world: World, start: number) => {
		const livePage = document.getElementById('page-scroll')!;
		const snackbar = page.getByRole('status').element().firstElementChild!;
		const moments = slideMoments(livePage, snackbar);
		await finished();
		const rest = snackbar.getBoundingClientRect().x;
		for (const { pageOffset, x } of moments) {
			expect(Math.sign(x - rest), 'the snackbar moves the way its page moves').toBe(
				Math.sign(start)
			);
			expect(x - rest).toBeCloseTo(pageOffset, 0);
		}
	}
);

Given('a page in the shell under a closing full-screen dialog', (world: World) => {
	world.page = document.createElement('div');
	world.page.id = 'page-scroll';
	const dialog = document.createElement('div');
	dialog.setAttribute('role', 'dialog');
	dialog.style.cssText = 'position: fixed; inset: 0; z-index: 8; background: black;';
	dialog.textContent = 'Add Exercise';
	world.page.append(dialog);
	const nav = document.createElement('nav');
	nav.innerHTML = '<span style="position: relative; display: block; height: 32px">Home</span>';
	document.body.append(world.page, nav);
});

const screenMotions = () =>
	document
		.getAnimations()
		.map((motion) => (motion.effect as KeyframeEffect).pseudoElement)
		.filter((pseudo): pseudo is string => !!pseudo);

When('the page changes going forward to the new page', async (world: World) => {
	const start = document.startViewTransition.bind(document);
	document.startViewTransition = ((update: ViewTransitionUpdateCallback) => {
		const pill = document.querySelector('nav span')!.getBoundingClientRect();
		const hit = document.elementFromPoint(pill.left + 4, pill.top + 4);
		world.onTop = hit?.closest('nav') ? 'nav' : (hit?.getAttribute('role') ?? hit?.tagName);
		return start(update);
	}) as typeof document.startViewTransition;
	try {
		await changePage('forward', () => (world.page.textContent = 'Stage Squat'));
	} finally {
		document.startViewTransition = start;
	}
	world.ended = screenMotions();
	document.querySelector('nav')?.remove();
});

Then(
	'the closing full-screen dialog stays above the bottom navigation bar as the page change starts',
	(world: World) => {
		expect(world.onTop, 'on top of the bar').toBe('dialog');
	}
);

Then('the new page still slides in going forward', async (world: World) => {
	expect(world.ended).toContain('::view-transition-old(page)');
	expect(slideOf(world.page), 'new page slides').toBeTruthy();
	await finished();
});
