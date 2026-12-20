import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { closeSnackbar, showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import Snackbar from './Snackbar.svelte';

Given(
	'the snackbar says {string} after an Exercise named {string}',
	async (_world: unknown, outcome: string, name: string) => {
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
);

Then('the word {string} shows inside the snackbar', (_world: unknown, word: string) => {
	const box = document.querySelector('.snackbar')!;
	const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
	let node: Node | null;
	while ((node = walker.nextNode())) {
		const at = node.textContent!.lastIndexOf(word);
		if (at < 0) continue;
		const range = document.createRange();
		range.setStart(node, at);
		range.setEnd(node, at + word.length);
		const shown = range.getBoundingClientRect();
		const clip = (node.parentElement!.closest('.text') ?? box).getBoundingClientRect();
		expect(shown.bottom).toBeLessThanOrEqual(clip.bottom + 0.5);
		expect(shown.right).toBeLessThanOrEqual(clip.right + 0.5);
		return;
	}
	throw new Error(`No "${word}" in the snackbar`);
});
