import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { closeSnackbar, showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { resetRouter } from '#lib/testing/fake-router.svelte.js';
import { twoFrames } from '#lib/testing/measure.js';
import ShellStage from '#lib/testing/ShellStage.svelte';

export interface World {
	stage: RenderResult<typeof ShellStage>;
	searchClosed: number;
	rowOpened: number;
	lastItemRuns: number;
	undos: number;
	worstOverlap: Promise<number>;
	positions: number[];
}

const status = () =>
	document.querySelector<HTMLElement>('[role=status] [aria-label="Close message"]')
		?.parentElement ?? null;
const fab = () => document.querySelector<HTMLElement>('button[aria-label="Add Exercise"]');

async function stage(world: World, searching: boolean) {
	await page.viewport(412, 915);
	closeSnackbar();
	await resetRouter();
	world.searchClosed = 0;
	world.rowOpened = 0;
	world.lastItemRuns = 0;
	world.undos = 0;
	world.stage = await render(ShellStage, {
		searching,
		onsearchclose: () => world.searchClosed++,
		onrowopen: () => world.rowOpened++,
		onlastitem: () => world.lastItemRuns++
	});
}

Given('the Owner searches on a page with a FAB', (world: World) => stage(world, true));
Given('a page with a FAB', (world: World) => stage(world, false));

const sayWithUndo = (world: World, text: string) =>
	showSnackbar({ text, action: { label: 'Undo', run: () => world.undos++ } });

When('a snackbar says {string} with Undo', async (world: World, text: string) => {
	sayWithUndo(world, text);
	await expect.poll(() => status()?.textContent).toContain(text);
});

When(
	'a snackbar says {string} with Undo, and {int} ms later the Owner taps "Undo" with a finger',
	async (world: World, text: string, ms: number) => {
		sayWithUndo(world, text);
		await new Promise((resolve) => setTimeout(resolve, ms));
		await commands.tap(page.getByRole('button', { name: 'Undo', exact: true }).selector);
		await twoFrames();
	}
);

Then(
	'the snackbar sits {int} px above the bottom of the screen',
	async (_world: World, gap: number) => {
		await expect.poll(() => innerHeight - status()!.getBoundingClientRect().bottom).toBe(gap);
	}
);

When('the Owner closes search', async (world: World) => {
	world.worstOverlap = new Promise<number>((resolve) => {
		let worst = -Infinity;
		const start = performance.now();
		const sample = () => {
			const message = status();
			const dock = fab();
			if (message && dock) {
				const overlap = message.getBoundingClientRect().bottom - dock.getBoundingClientRect().top;
				worst = Math.max(worst, overlap);
			}
			if (performance.now() - start < 300) requestAnimationFrame(sample);
			else resolve(worst);
		};
		requestAnimationFrame(sample);
	});
	await world.stage.rerender({ searching: false });
});

When('the add dialog opens and closes again', async (world: World) => {
	const at = () => status()!.getBoundingClientRect().bottom;
	const seen: number[] = [];
	let sampling = true;
	const sample = () => {
		if (status()) seen.push(at());
		if (sampling) requestAnimationFrame(sample);
	};
	requestAnimationFrame(sample);
	await world.stage.rerender({ dialog: true });
	await new Promise((resolve) => setTimeout(resolve, 300));
	await world.stage.rerender({ dialog: false });
	await new Promise((resolve) => setTimeout(resolve, 300));
	sampling = false;
	world.positions = seen;
});

Then('the snackbar never moved', (world: World) => {
	expect(world.positions.length).toBeGreaterThan(10);
	expect(Math.max(...world.positions) - Math.min(...world.positions)).toBeLessThanOrEqual(0.5);
});

Then('the snackbar never covers the FAB in the first 300 ms', async (world: World) => {
	expect(await world.worstOverlap).toBeLessThanOrEqual(0);
});

Then('the snackbar ends above the FAB', async () => {
	await expect.element(page.getByRole('button', { name: 'Add Exercise' })).toBeVisible();
	await expect
		.poll(() => fab()!.getBoundingClientRect().top - status()!.getBoundingClientRect().bottom)
		.toBeGreaterThanOrEqual(0);
});

Then('the snackbar comes before the FAB in focus order', () => {
	expect(status()!.compareDocumentPosition(fab()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

When('the Owner focuses Undo and presses {string}', async (_world: World, key: string) => {
	page.getByRole('button', { name: 'Undo' }).element().focus();
	await expect.element(page.getByRole('button', { name: 'Undo' })).toHaveFocus();
	await userEvent.keyboard(`{${key}}`);
});

Then('Undo ran', (world: World) => {
	expect(world.undos).toBe(1);
});

Then('no snackbar shows', async () => {
	await expect.poll(status).toBeNull();
});

Then('the page has the focus', async () => {
	await expect.element(page.getByRole('main')).toHaveFocus();
});

When('the Owner swipes the snackbar {int} px sideways', (_world: World, distance: number) => {
	const target = status()!;
	const box = target.getBoundingClientRect();
	const y = box.top + box.height / 2;
	const at = (type: string, x: number) =>
		target.dispatchEvent(
			new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y })
		);
	at('pointerdown', box.left + 10);
	for (let step = 1; step <= 10; step++) at('pointermove', box.left + 10 + (distance * step) / 10);
	at('pointerup', box.left + 10 + distance);
});

After(async () => {
	await Promise.resolve(document.documentElement.style.removeProperty('--snackbar-gap'));
});

Given("the shell's snackbar gap is {int} px", (_world: World, gap: number) => {
	document.documentElement.style.setProperty('--snackbar-gap', `${gap}px`);
});

Then(
	'the snackbar sits {int} px from each side of the screen',
	async (_world: World, gap: number) => {
		await expect.poll(() => status()?.getBoundingClientRect().left).toBe(gap);
		const box = status()!.getBoundingClientRect();
		expect(document.documentElement.clientWidth - box.right).toBe(gap);
	}
);
