import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Snackbar from '../components/Snackbar.svelte';
import { closeSnackbar, showSnackbar } from '../snackbar/snackbar.svelte.js';

export const snackbarBox = () =>
	page.getByRole('button', { name: 'Close message' }).element().parentElement!;

function shownRange(text: string): Range {
	const box = snackbarBox();
	const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
	let node: Node | null;
	while ((node = walker.nextNode())) {
		const box = node.parentElement!.getBoundingClientRect();
		const at = node.textContent!.lastIndexOf(text);
		if (at < 0 || box.width <= 1 || box.height <= 1) continue;
		const range = document.createRange();
		range.setStart(node, at);
		range.setEnd(node, at + text.length);
		return range;
	}
	throw new Error(`No shown "${text}" in the snackbar`);
}

export async function sayOutcome(outcome: string, name: string) {
	await page.viewport(412, 915);
	closeSnackbar();
	await render(Snackbar, {});
	showSnackbar({
		text: `${name} ${outcome}`,
		subject: name,
		action: { label: 'Undo', run: () => {} }
	});
	await expect.element(page.getByRole('button', { name: 'Undo' })).toBeVisible();
}

export function expectShownInside(word: string) {
	const shown = shownRange(word).getBoundingClientRect();
	const box = snackbarBox().getBoundingClientRect();
	expect(shown.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
	expect(shown.right).toBeLessThanOrEqual(box.right + 0.5);
	expect(shown.width).toBeGreaterThan(0);
}

export function expectAfterEllipsis(word: string) {
	const outcome = shownRange(word).getBoundingClientRect();
	const ellipsis = shownRange('…').getBoundingClientRect();
	expect(Math.abs(outcome.top - ellipsis.top)).toBeLessThan(2);
	expect(outcome.left - ellipsis.right).toBeGreaterThanOrEqual(0);
	expect(outcome.left - ellipsis.right).toBeLessThanOrEqual(6);
}
