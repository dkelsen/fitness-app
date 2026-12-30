import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import BasicDialog from '../components/BasicDialog.svelte';

export const dialogButtons = () =>
	createRawSnippet(() => ({
		render: () => '<span><button class="btn">Cancel</button><button class="btn">OK</button></span>'
	}));

export async function openNameDialog(headline: string, label: string) {
	await render(BasicDialog, {
		headline,
		field: createRawSnippet(() => ({
			render: () => `<label>${label} <input autocomplete="off" /></label>`
		})),
		children: dialogButtons()
	});
}

export async function expectFieldFocused(label: string) {
	await expect.element(page.getByRole('textbox', { name: label })).toHaveFocus();
}

export function expectNoDescription(headline: string) {
	const dialog = page.getByRole('alertdialog', { name: headline }).element();
	expect(dialog.hasAttribute('aria-describedby')).toBe(false);
}
