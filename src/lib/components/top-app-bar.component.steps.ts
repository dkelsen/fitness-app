import { Given, Then, When } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from './AppShell.svelte';
import Scaffold from './Scaffold.svelte';

interface World {
	screen: RenderResult<typeof Scaffold, typeof AppShell>;
}

const scroller = () => document.getElementById('page-scroll')!;
const bar = (world: World) => world.screen.getByRole('main').element().querySelector('header')!;
const smallTitle = (world: World, title: string) =>
	[...bar(world).querySelectorAll('span')].find((span) => span.textContent === title)!;
const opacityOf = (element: Element) => getComputedStyle(element).opacity;

Given('a long sub-page titled {string}', async (world: World, title: string) => {
	world.screen = await render(
		Scaffold,
		{
			title,
			back: true,
			children: createRawSnippet(() => ({
				render: () => '<div><p>120 Exercises</p><div style="height: 3000px"></div></div>'
			}))
		},
		{ wrapper: AppShell }
	);
	await expect.element(world.screen.getByText('120 Exercises')).toBeVisible();
});

Given('the bar does not show {string} small', (world: World, title: string) => {
	expect(opacityOf(smallTitle(world, title))).toBe('0');
});

When('the Owner scrolls the page down by {int} pixels', async (_world: World, pixels: number) => {
	scroller().scrollTo(0, pixels);
	await expect.poll(() => scroller().scrollTop).toBeGreaterThan(200);
});

Then('the bar shows {string} small', async (world: World, title: string) => {
	await expect.poll(() => opacityOf(smallTitle(world, title))).toBe('1');
});

Then('the bar is at the top of the screen', (world: World) => {
	expect(bar(world).getBoundingClientRect().y).toBe(0);
});

Then('Back is on the screen', async (world: World) => {
	await expect.element(world.screen.getByRole('button', { name: 'Back' })).toBeInViewport();
});
