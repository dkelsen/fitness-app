import { Given, Then, When } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import BasicDialog from './BasicDialog.svelte';
import { holdOpeningAt } from '#lib/testing/hold-opening.js';
import { twoFrames } from '#lib/testing/measure.js';
import {
	dialogButtons,
	expectFieldFocused,
	expectNoDescription,
	openNameDialog
} from '#lib/testing/basic-dialog-screen.js';

interface World {
	saves: number;
}

const box = () => document.querySelector<HTMLElement>('[role=alertdialog]')!;
const scrolls = (element: HTMLElement) => element.scrollHeight > element.clientHeight;
const fullyOnScreen = (element: Element) => {
	const { top, bottom, left, right } = element.getBoundingClientRect();
	return top >= 0 && bottom <= innerHeight && left >= 0 && right <= innerWidth;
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

Given(
	'a basic dialog {string} with a field {string} and no text',
	(_world, headline: string, label: string) => openNameDialog(headline, label)
);

Given(
	'a basic dialog {string} with the text {string}',
	async (_world, headline: string, text: string) => {
		await render(BasicDialog, { headline, text, children: dialogButtons() });
	}
);

Then('the field {string} has the focus', (_world, label: string) => expectFieldFocused(label));

Then('the dialog {string} has no description', (_world, headline: string) => {
	expectNoDescription(headline);
});

Then(
	'the dialog {string} is described by {string}',
	async (_world, headline: string, text: string) => {
		await expect
			.element(page.getByRole('alertdialog', { name: headline }))
			.toHaveAccessibleDescription(text);
	}
);

Then('the dialog shows no field', () => {
	expect(box().querySelectorAll('input, textarea, select')).toHaveLength(0);
});

Given('a basic dialog {string} that starts to open', async (world: World, headline: string) => {
	world.saves = 0;
	await page.viewport(412, 915);
	await render(BasicDialog, {
		headline,
		field: createRawSnippet(() => ({ render: () => '<input aria-label="Name" />' })),
		children: createRawSnippet(() => ({
			render: () => '<button class="btn">Save</button>',
			setup: (button) => button.addEventListener('click', () => world.saves++)
		}))
	});
	await holdOpeningAt(0, box);
});

When(
	'{int} ms later the Owner taps {string} with a finger',
	async (_world: World, ms: number, name: string) => {
		await holdOpeningAt(ms, box);
		await commands.tap(page.getByRole('button', { name, exact: true }).selector);
		await twoFrames();
	}
);

Then('Save ran once', (world: World) => {
	expect(world.saves).toBe(1);
});
