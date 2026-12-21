import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

interface World {
	page: HTMLElement;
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
