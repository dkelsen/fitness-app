import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';
import { closeSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { twoFrames } from '#lib/testing/measure.js';
import {
	atMoments,
	changePage,
	changePageWithUndo,
	finished,
	openStagePage
} from '#lib/testing/page-transition-screen.js';

interface World {
	edits: number;
	deletes: number;
	undos: number;
}

After(async () => {
	await Promise.resolve();
	closeSnackbar();
	delete document.documentElement.dataset.transition;
});

Given('a new page that offers Edit and Delete', async (world: World) => {
	world.edits = 0;
	world.deletes = 0;
	await openStagePage({ onedit: () => world.edits++, ondelete: () => world.deletes++ });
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
	'the page is coming in, and {int} ms in the Owner taps {string} with a finger',
	(_world: World, ms: number, name: string) => slideInAndTouch(name, ms, 0)
);

When(
	'the page is coming in, and {int} ms in the Owner holds {string} with a finger for {int} ms',
	(_world: World, ms: number, name: string, holdMs: number) => slideInAndTouch(name, ms, holdMs)
);

When(
	'the page is coming in, and {int} ms in the Owner holds a finger for {int} ms where {string} will be',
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
	'the Owner goes back to a page with an Undo offer, and {int} ms in taps {string} with a finger',
	async (world: World, ms: number, name: string) => {
		world.undos = 0;
		await changePageWithUndo('back', () => world.undos++);
		await new Promise((resolve) => setTimeout(resolve, ms));
		await commands.tap(page.getByRole('button', { name, exact: true }).selector);
		await finished();
		await clickFromReleaseHasLanded();
	}
);

Then('Undo ran once', (world: World) => {
	expect(world.undos).toBe(1);
});

When('a page starts to come back with an Undo offer', async (world: World) => {
	world.undos = 0;
	await changePageWithUndo('back', () => world.undos++);
});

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
