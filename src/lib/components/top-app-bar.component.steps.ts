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
	const headline = world.screen.getByRole('heading', { name: title, level: 1 }).element();
	scroller().scrollTo(0, 0);
	await expect.poll(() => opacityOf(smallTitle(world, title))).toBe('0');
	const under = bar(world).getBoundingClientRect().bottom;
	const { top, height } = headline.getBoundingClientRect();
	scroller().scrollTo(0, Math.ceil(top + height * 0.75 - under));
	await expect.poll(() => headline.getBoundingClientRect().bottom - under).toBeLessThan(height / 2);
	await expect.poll(() => opacityOf(smallTitle(world, title))).toBe('1');
});

Then('the bar is at the top of the screen', (world: World) => {
	expect(bar(world).getBoundingClientRect().y).toBe(0);
});

Then('Back is on the screen', async (world: World) => {
	await expect.element(world.screen.getByRole('button', { name: 'Back' })).toBeInViewport();
});

const headline = (world: World, title: string) =>
	world.screen.getByRole('heading', { level: 1, name: title, exact: true });

const linesOf = (element: HTMLElement) => {
	const range = document.createRange();
	range.selectNodeContents(element);
	return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
};

const shownInFull = (element: HTMLElement) => {
	const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
	return element.getBoundingClientRect().height >= linesOf(element) * lineHeight - 1;
};

Then(
	'the headline shows {string} in full, on {int} lines at most',
	async (world: World, title: string, lines: number) => {
		const heading = headline(world, title);
		await expect.element(heading).toBeVisible();
		const element = heading.element() as HTMLElement;
		expect(shownInFull(element)).toBe(true);
		expect(linesOf(element)).toBeLessThanOrEqual(lines);
	}
);

Then(
	'the headline shows {string} in full, at {int} px',
	async (world: World, title: string, size: number) => {
		const heading = headline(world, title);
		await expect.element(heading).toBeVisible();
		const element = heading.element() as HTMLElement;
		expect(shownInFull(element)).toBe(true);
		expect(getComputedStyle(element).fontSize).toBe(`${size}px`);
	}
);

Then(
	'the headline shows {int} lines at {int} px, cut off with "…"',
	async (world: World, lines: number, size: number) => {
		const heading = world.screen.getByRole('heading', { level: 1 }).last();
		await expect.element(heading).toBeVisible();
		const element = heading.element() as HTMLElement;
		const style = getComputedStyle(element);
		expect(style.fontSize).toBe(`${size}px`);
		expect(linesOf(element), 'laid out').toBeGreaterThan(lines);
		const height = element.getBoundingClientRect().height;
		expect(Math.abs(height - lines * parseFloat(style.lineHeight))).toBeLessThanOrEqual(1);
		expect(style.webkitLineClamp, 'ends with …').toBe(String(lines));
	}
);

const content = createRawSnippet(() => ({ render: () => '<p>120 Exercises</p>' }));

Given(
	'a page with no Back, titled {string}, with the subtitle {string}',
	async (world: World, title: string, subtitle: string) => {
		world.screen = await render(
			Scaffold,
			{ title, subtitle, children: content },
			{ wrapper: AppShell }
		);
	}
);

Given(
	'a page with no Back, titled {string}, with the action {string}',
	async (world: World, title: string, action: string) => {
		const actions = createRawSnippet(() => ({ render: () => `<button>${action}</button>` }));
		world.screen = await render(
			Scaffold,
			{ title, actions, children: content },
			{ wrapper: AppShell }
		);
	}
);

Then(
	'the subtitle {string} shows under the headline {string}',
	async (world: World, subtitle: string, title: string) => {
		const line = world.screen.getByRole('main').getByText(subtitle, { exact: true });
		await expect.element(line).toBeVisible();
		expect(line.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(
			headline(world, title).element().getBoundingClientRect().bottom
		);
	}
);
