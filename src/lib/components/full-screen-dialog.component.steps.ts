import { Given, Then, When } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect, onTestFinished, vi, type Mock } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import FullScreenDialog from './FullScreenDialog.svelte';
import { holdOpeningAt } from '#lib/testing/hold-opening.js';
import { twoFrames } from '#lib/testing/measure.js';
import type { TrainingScreen } from '#lib/testing/training-screen.js';

interface World extends TrainingScreen {
	title: string;
	tapsBehind: number;
	back?: Mock;
}

const dialog = (world: World) => page.getByRole('dialog', { name: world.title, exact: true });
const title = (world: World) => dialog(world).getByRole('heading', { name: world.title });
const header = (world: World) => title(world).element().closest('header')!;

const textOutsideButtons = (element: Element) => {
	const words: string[] = [];
	const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		if (!node.parentElement?.closest('button')) words.push(node.textContent ?? '');
	}
	return words.join(' ').replace(/\s+/g, ' ').trim();
};

async function renderDialog(
	world: World,
	name: string,
	more: { subtitle?: string; back?: { label: string; go: () => void } } = {}
) {
	world.title = name;
	await render(FullScreenDialog, {
		name: 'exercise-edit',
		title: name,
		dirty: () => false,
		keep: vi.fn(),
		onsave: vi.fn(),
		...more,
		children: createRawSnippet(() => ({ render: () => '<p>The form</p>' }))
	});
}

Given('a full-screen dialog {string}', (world: World, name: string) => renderDialog(world, name));

Given(
	'a full-screen dialog {string} with the subtitle {string}',
	(world: World, name: string, subtitle: string) => renderDialog(world, name, { subtitle })
);

Given(
	'a full-screen dialog {string} with a back {string}',
	(world: World, name: string, label: string) => {
		world.back = vi.fn();
		return renderDialog(world, name, { back: { label, go: world.back } });
	}
);

Then(
	'the dialog {string} shows {string} under its title',
	async (world: World, name: string, subtitle: string) => {
		const named = page.getByRole('dialog', { name, exact: true });
		const line = named.getByText(subtitle, { exact: true });
		await expect.element(line).toBeVisible();
		const below = line.element().getBoundingClientRect().top;
		expect(below).toBeGreaterThanOrEqual(title(world).element().getBoundingClientRect().bottom);
		expect(header(world).contains(line.element())).toBe(true);
	}
);

Then('the dialog is named {string}', async (_world: World, name: string) => {
	await expect.element(page.getByRole('dialog')).toHaveAccessibleName(name);
});

Then('the dialog {string} shows no subtitle', (world: World, name: string) => {
	expect(textOutsideButtons(header(world))).toBe(name);
});

Then(
	'the dialog shows the button {string} at the top left',
	async (world: World, label: string) => {
		const button = dialog(world).getByRole('button', { name: label, exact: true });
		await expect.element(button).toBeVisible();
		expect(dialog(world).getByRole('button').elements()[0]).toBe(button.element());
		expect(button.element().getBoundingClientRect().right).toBeLessThanOrEqual(
			title(world).element().getBoundingClientRect().left
		);
	}
);

Then('the dialog shows no button {string}', async (world: World, label: string) => {
	await expect
		.element(dialog(world).getByRole('button', { name: label, exact: true }))
		.not.toBeInTheDocument();
});

Then('the dialog went back one step', (world: World) => {
	expect(world.back).toHaveBeenCalledOnce();
});

Then('the dialog {string} is still open', async (_world: World, name: string) => {
	await expect.element(page.getByRole('dialog', { name, exact: true })).toBeVisible();
});

Given('a browser that does not focus a button on a press, as Safari', () => {
	const keepFocus = (event: MouseEvent) => event.preventDefault();
	addEventListener('mousedown', keepFocus, true);
	onTestFinished(() => removeEventListener('mousedown', keepFocus, true));
});

const tapButton = (name: string) =>
	commands.tap(page.getByRole('button', { name, exact: true }).selector);

async function openPageWithFab(world: World, name: string) {
	world.title = name;
	await page.viewport(412, 915);
	const { openPage } = await import('#lib/testing/training-screen.js');
	await openPage(world, '/programs');
	await expect.element(page.getByRole('button', { name, exact: true })).toBeVisible();
}

Given(
	'the Owner opened a full-screen dialog with a tap on {string}',
	async (world: World, name: string) => {
		await openPageWithFab(world, name);
		await tapButton(name);
		await expect.element(dialog(world)).toBeVisible();
	}
);

Then('{string} has the focus', async (_world: World, name: string) => {
	await expect.element(page.getByRole('button', { name, exact: true })).toHaveFocus();
});

Given('a page with a FAB that opens a full-screen dialog {string}', openPageWithFab);

function countTapsBehind(world: World) {
	world.tapsBehind = 0;
	const count = ({ target }: MouseEvent) => {
		if (!(target as Element).closest('[role=dialog]')) world.tapsBehind++;
	};
	addEventListener('click', count, true);
	onTestFinished(() => removeEventListener('click', count, true));
}

When(
	'the Owner taps the FAB, and {int} ms later taps {string} with a finger',
	async (world: World, ms: number, name: string) => {
		await Promise.all([holdOpeningAt(ms, () => dialog(world).query()), tapButton(world.title)]);
		countTapsBehind(world);
		await tapButton(name);
		await twoFrames();
	}
);

Then('the dialog closes', async (world: World) => {
	await expect.element(dialog(world)).not.toBeInTheDocument();
});

Then('the page behind took no tap', (world: World) => {
	expect(world.tapsBehind).toBe(0);
});
