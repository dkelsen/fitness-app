import { expect, it, vi } from 'vitest';
import AllPage from '../../routes/exercises/all/+page.svelte';
import {
	fabNamed,
	openPage,
	scrollPageDown,
	topAppBar,
	type ListPageWorld
} from '../testing/list-page-screen.js';
import { flushSync } from 'svelte';
import { userEvent } from 'vitest/browser';
import { placeOf } from '../testing/measure.js';

async function onAllList() {
	const world = {} as ListPageWorld;
	await openPage(world, AllPage);
	return world;
}

it('The Add Exercise button sits at the lower right, above the navigation bar', async () => {
	const world = await onAllList();

	const button = fabNamed(world, 'Add Exercise');
	await expect.element(button).toBeVisible();
	const fabBox = button.element().getBoundingClientRect();
	const nav = world.screen
		.getByRole('navigation', { name: 'Main' })
		.element()
		.getBoundingClientRect();
	expect(fabBox.right).toBeGreaterThan(innerWidth - 24);
	expect(fabBox.bottom).toBeLessThanOrEqual(nav.top);
	expect(fabBox.width).toBe(56);
	expect(fabBox.height).toBe(56);
});

it('The tooltip goes 1.5 s after the pointer leaves', async () => {
	const world = await onAllList();
	const tooltip = () => world.screen.getByText('Add Exercise', { exact: true });
	await userEvent.hover(fabNamed(world, 'Add Exercise'));
	await expect.element(tooltip()).toBeVisible();

	let beforeTime: number;
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	try {
		fabNamed(world, 'Add Exercise')
			.element()
			.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
		vi.advanceTimersByTime(1499);
		flushSync();
		beforeTime = tooltip().elements().length;
		vi.advanceTimersByTime(1);
		flushSync();
	} finally {
		vi.useRealTimers();
	}

	expect(beforeTime).toBe(1);
	await expect.element(tooltip()).not.toBeInTheDocument();
});

it('The Add Exercise button stays put when the page scrolls', async () => {
	const world = await onAllList();
	await expect.element(fabNamed(world, 'Add Exercise')).toBeVisible();
	const before = placeOf(fabNamed(world, 'Add Exercise').element());

	await scrollPageDown(world, 600);

	expect(placeOf(fabNamed(world, 'Add Exercise').element())).toEqual(before);
	await vi.waitFor(() =>
		expect(getComputedStyle(topAppBar(world)).backgroundColor).toBe('rgb(27, 29, 34)')
	);
});
