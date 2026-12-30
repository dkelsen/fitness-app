import { createRawSnippet } from 'svelte';
import { expect, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import FullScreenDialog from '../components/FullScreenDialog.svelte';

export interface FullScreenDialogWorld {
	title: string;
}

export const dialog = (world: FullScreenDialogWorld) =>
	page.getByRole('dialog', { name: world.title, exact: true });
export const title = (world: FullScreenDialogWorld) =>
	dialog(world).getByRole('heading', { name: world.title });
export const header = (world: FullScreenDialogWorld) => title(world).element().closest('header')!;

const textOutsideButtons = (element: Element) => {
	const words: string[] = [];
	const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		if (!node.parentElement?.closest('button')) words.push(node.textContent ?? '');
	}
	return words.join(' ').replace(/\s+/g, ' ').trim();
};

export function expectNoSubtitle(world: FullScreenDialogWorld, name: string) {
	expect(textOutsideButtons(header(world))).toBe(name);
}

export async function renderDialog(
	world: FullScreenDialogWorld,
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
