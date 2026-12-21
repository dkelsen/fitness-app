import { Given, Then } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import BasicDialog from './BasicDialog.svelte';

const box = () => document.querySelector<HTMLElement>('[role=alertdialog]')!;
const scrolls = (element: HTMLElement) => element.scrollHeight > element.clientHeight;
const fullyOnScreen = (element: Element) => {
	const { top, bottom } = element.getBoundingClientRect();
	return top >= 0 && bottom <= innerHeight;
};

Given(
	'a basic dialog {string} with a long text, on a screen {int} px tall',
	async (_world, headline: string, height: number) => {
		await page.viewport(412, height);
		await render(BasicDialog, {
			headline,
			text: 'A long text. '.repeat(40),
			children: createRawSnippet(() => ({
				render: () =>
					'<span><button class="btn">Cancel</button><button class="btn">OK</button></span>'
			}))
		});
		await expect.element(page.getByRole('alertdialog', { name: headline })).toBeVisible();
	}
);

Then('the text of the dialog scrolls', () => {
	expect(scrolls(box().querySelector('p')!)).toBe(true);
});

Then('the headline {string} is fully on the screen', async (_world, headline: string) => {
	await expect
		.poll(() => fullyOnScreen(page.getByRole('heading', { name: headline }).element()))
		.toBe(true);
});

Then('the button {string} is fully on the screen', async (_world, label: string) => {
	await expect
		.poll(() => fullyOnScreen(page.getByRole('button', { name: label }).element()))
		.toBe(true);
});

Then('the dialog box itself does not scroll', () => {
	expect(scrolls(box())).toBe(false);
});
