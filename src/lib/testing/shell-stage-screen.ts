import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { closeSnackbar, showSnackbar } from '../snackbar/snackbar.svelte.js';
import { resetRouter } from './fake-router.svelte.js';
import ShellStage from './ShellStage.svelte';

export interface World {
	stage: RenderResult<typeof ShellStage>;
	searchClosed: number;
	rowOpened: number;
	lastItemRuns: number;
	undos: number;
	worstOverlap: Promise<number>;
	positions: number[];
}

export const status = () =>
	document.querySelector<HTMLElement>('[role=status] [aria-label="Close message"]')
		?.parentElement ?? null;
export const fab = () => document.querySelector<HTMLElement>('button[aria-label="Add Exercise"]');

export async function stage(world: World, searching: boolean) {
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

export const sayWithUndo = (world: World, text: string) =>
	showSnackbar({ text, action: { label: 'Undo', run: () => world.undos++ } });

export async function saySettled(world: World, text: string) {
	sayWithUndo(world, text);
	await expect.poll(() => status()?.textContent).toContain(text);
}

export async function expectAboveScreenBottom(gap: number) {
	await expect.poll(() => innerHeight - status()!.getBoundingClientRect().bottom).toBe(gap);
}

export async function closeSearch(world: World) {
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
}

export async function openAndCloseAddDialog(world: World) {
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
}

export function expectNeverMoved(world: World) {
	expect(world.positions.length).toBeGreaterThan(10);
	expect(Math.max(...world.positions) - Math.min(...world.positions)).toBeLessThanOrEqual(0.5);
}

export async function expectNeverCoveredFab(world: World) {
	expect(await world.worstOverlap).toBeLessThanOrEqual(0);
}

export async function expectEndsAboveFab() {
	await expect.element(page.getByRole('button', { name: 'Add Exercise' })).toBeVisible();
	await expect
		.poll(() => fab()!.getBoundingClientRect().top - status()!.getBoundingClientRect().bottom)
		.toBeGreaterThanOrEqual(0);
}

export function expectBeforeFabInFocusOrder() {
	expect(status()!.compareDocumentPosition(fab()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
}

export const setSnackbarGap = (gap: number) =>
	document.documentElement.style.setProperty('--snackbar-gap', `${gap}px`);

export const resetSnackbarGap = () =>
	document.documentElement.style.removeProperty('--snackbar-gap');

export async function expectSideMargins(gap: number) {
	await expect.poll(() => status()?.getBoundingClientRect().left).toBe(gap);
	const box = status()!.getBoundingClientRect();
	expect(document.documentElement.clientWidth - box.right).toBe(gap);
}
