import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '../components/AppShell.svelte';
import Scaffold from '../components/Scaffold.svelte';

export interface TopAppBarWorld {
	screen: RenderResult<typeof Scaffold, typeof AppShell>;
}

export const scroller = () => document.getElementById('page-scroll')!;
export const bar = (world: TopAppBarWorld) =>
	world.screen.getByRole('main').element().querySelector('header')!;
export const smallTitle = (world: TopAppBarWorld, title: string) =>
	[...bar(world).querySelectorAll('span')].find((span) => span.textContent === title)!;
export const opacityOf = (element: Element) => getComputedStyle(element).opacity;
export const headline = (world: TopAppBarWorld, title: string) =>
	world.screen.getByRole('heading', { level: 1, name: title, exact: true });

export const linesOf = (element: HTMLElement) => {
	const range = document.createRange();
	range.selectNodeContents(element);
	return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
};

const shownInFull = (element: HTMLElement) => {
	const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
	return element.getBoundingClientRect().height >= linesOf(element) * lineHeight - 1;
};

export async function openSubPage(world: TopAppBarWorld, title: string) {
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
}

export async function scrollDown(pixels: number) {
	scroller().scrollTo(0, pixels);
	await expect.poll(() => scroller().scrollTop).toBeGreaterThan(200);
}

export async function expectBackOnScreen(world: TopAppBarWorld) {
	await expect.element(world.screen.getByRole('button', { name: 'Back' })).toBeInViewport();
}

export async function expectShownInFull(world: TopAppBarWorld, title: string) {
	const heading = headline(world, title);
	await expect.element(heading).toBeVisible();
	const element = heading.element() as HTMLElement;
	expect(shownInFull(element)).toBe(true);
	return element;
}
