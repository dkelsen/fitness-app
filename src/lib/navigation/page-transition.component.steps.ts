import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';

interface World {
	page: HTMLElement;
	edits: number;
	deletes: number;
	fades: { pseudo: string; start: number; end: number }[];
}

After(async (world: World) => {
	await Promise.resolve();
	world.page?.remove();
	delete document.documentElement.dataset.transition;
});

Given('a page in the shell', (world: World) => {
	world.page = document.createElement('div');
	world.page.id = 'page-scroll';
	world.page.textContent = 'Old page';
	document.body.append(world.page);
});

When('the page changes going {word}', async (world: World, way: string) => {
	document.documentElement.dataset.transition = way;
	const transition = document.startViewTransition(() => {
		world.page.textContent = 'New page';
	});
	await transition.ready;
	world.fades = document
		.getAnimations()
		.map((motion) => motion.effect as KeyframeEffect)
		.filter((effect) => effect.pseudoElement?.includes('(page)'))
		.filter((effect) => effect.getKeyframes().some((frame) => 'opacity' in frame))
		.map((effect) => {
			const timing = effect.getComputedTiming();
			const delay = Number(timing.delay ?? 0);
			return {
				pseudo: effect.pseudoElement!,
				start: delay,
				end: delay + Number(timing.activeDuration)
			};
		});
	transition.skipTransition();
	await transition.finished.catch(() => {});
});

Then('the old page has faded out before the new page starts to fade in', (world: World) => {
	const out = world.fades.find((fade) => fade.pseudo.includes('old'));
	const fadeIn = world.fades.find((fade) => fade.pseudo.includes('new'));
	expect(out, 'old page fades').toBeTruthy();
	expect(fadeIn, 'new page fades').toBeTruthy();
	expect(fadeIn!.start).toBeGreaterThanOrEqual(out!.end);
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

async function slideInAndTouch(name: string, afterMs: number, holdMs: number) {
	document.documentElement.dataset.transition = 'forward';
	const transition = document.startViewTransition(() => {});
	await transition.ready;
	await new Promise((resolve) => setTimeout(resolve, afterMs));
	await commands.tap(page.getByRole('button', { name, exact: true }).selector, holdMs);
	await transition.finished.catch(() => {});
	await new Promise((resolve) => setTimeout(resolve, 100));
}

When(
	'the page slides in going forward, and {int} ms in the Owner taps {string} with a finger',
	(_world: World, ms: number, name: string) => slideInAndTouch(name, ms, 0)
);

When(
	'the page slides in going forward, and {int} ms in the Owner holds {string} with a finger for {int} ms',
	(_world: World, ms: number, name: string, holdMs: number) => slideInAndTouch(name, ms, holdMs)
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
