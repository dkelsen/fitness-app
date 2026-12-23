import { Given, Then } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect, vi, type Mock } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import FullScreenDialog from './FullScreenDialog.svelte';

interface World {
	title: string;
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
	await expect.element(dialog(world)).toBeVisible();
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
	async (world: World, _name: string, subtitle: string) => {
		const line = dialog(world).getByText(subtitle, { exact: true });
		await expect.element(line).toBeVisible();
		const below = line.element().getBoundingClientRect().top;
		expect(below).toBeGreaterThanOrEqual(title(world).element().getBoundingClientRect().bottom);
		expect(header(world).contains(line.element())).toBe(true);
	}
);

Then('the dialog is named {string}', async (world: World, name: string) => {
	await expect.element(page.getByRole('dialog')).toHaveAccessibleName(name);
	expect(world.title).toBe(name);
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

Then('the dialog {string} is still open', async (world: World, name: string) => {
	await expect.element(page.getByRole('dialog', { name, exact: true })).toBeVisible();
	expect(world.title).toBe(name);
});
