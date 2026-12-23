import { Given, Then, When } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { nextFrame } from '#lib/testing/measure.js';
import AppShell from './AppShell.svelte';
import Tabs from './Tabs.svelte';

interface World {
	screen: RenderResult<typeof Tabs> | RenderResult<typeof Tabs, typeof AppShell>;
	label: string;
	tabs: { id: string; label: string }[];
	left?: Record<string, number>;
}

const tablist = (world: World) => world.screen.getByRole('tablist', { name: world.label });
const tab = (world: World, name: string) => tablist(world).getByRole('tab', { name, exact: true });
const tabs = (world: World) => tablist(world).getByRole('tab').elements();
const idOf = (world: World, name: string) => world.tabs.find((one) => one.label === name)!.id;

const colourOfToken = (name: string) => {
	const probe = document.createElement('div');
	probe.style.color = `var(${name})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).color;
	probe.remove();
	return colour;
};

const indicatorOf = (element: Element) => getComputedStyle(element, '::after');

const SUBPIXEL_PX = 1;

const fullyOnScreen = (element: Element) => {
	const { left, right } = element.getBoundingClientRect();
	return left >= 0 && right <= innerWidth + SUBPIXEL_PX;
};

async function renderTabs(
	world: World,
	label: string,
	names: string[],
	chosen: string,
	end?: string
) {
	world.label = label;
	world.tabs = names.map((name) => ({ id: name.toLowerCase().replace(/\s+/g, '-'), label: name }));
	world.screen = await render(Tabs, {
		label,
		tabs: world.tabs,
		selected: idOf(world, chosen),
		end: end
			? createRawSnippet(() => ({ render: () => `<button aria-label="${end}">+</button>` }))
			: undefined,
		children: createRawSnippet(() => ({ render: () => '<p>The view</p>' }))
	});
}

async function tabInto(world: World) {
	const start = document.createElement('button');
	start.textContent = 'Before the tabs';
	world.screen.container.prepend(start);
	start.focus();
	await userEvent.tab();
	start.remove();
}

function days(count: number, first: string, last: string) {
	const prefix = first.replace(/\d+$/, '');
	const start = Number(first.slice(prefix.length));
	const names = Array.from({ length: count }, (_, i) => `${prefix}${start + i}`);
	if (names.at(-1) !== last)
		throw new Error(`${count} days from "${first}" end at "${names.at(-1)}", not "${last}"`);
	return names;
}

Given(
	'{string} tabs of {string}, {string} and {string}, with {string} chosen',
	(world: World, label: string, a: string, b: string, c: string, chosen: string) =>
		renderTabs(world, label, [a, b, c], chosen)
);

Given(
	'{string} tabs of {int} Workout Days {string} to {string}, with {string} chosen, on a screen {int} px wide',
	async (
		world: World,
		label: string,
		count: number,
		first: string,
		last: string,
		chosen: string,
		width: number
	) => {
		await page.viewport(width, 800);
		await renderTabs(world, label, days(count, first, last), chosen);
	}
);

Given(
	'{string} tabs of {int} Workout Days {string} to {string}, with {string} chosen, and a button {string} at the end, on a screen {int} px wide',
	async (
		world: World,
		label: string,
		count: number,
		first: string,
		last: string,
		chosen: string,
		end: string,
		width: number
	) => {
		await page.viewport(width, 800);
		await renderTabs(world, label, days(count, first, last), chosen, end);
	}
);

const pageScroll = () => document.getElementById('page-scroll')!;

async function scrollPageTo(top: number) {
	pageScroll().scrollTop = top;
	await nextFrame();
	await nextFrame();
}

async function tapTab(world: World, name: string) {
	await commands.tap(tab(world, name).selector);
	await expect.element(tab(world, name)).toHaveAttribute('aria-selected', 'true');
	await new Promise((resolve) => setTimeout(resolve, 600));
}

async function renderOnLongPage(world: World, chosen: string) {
	await world.screen.unmount();
	world.screen = await render(
		Tabs,
		{
			label: world.label,
			tabs: world.tabs,
			selected: idOf(world, chosen),
			sticky: true,
			children: createRawSnippet(() => ({
				render: () => '<p style="height: 4000px; margin: 0">The view</p>'
			}))
		},
		{ wrapper: AppShell }
	);
	const headline = document.createElement('h1');
	headline.style.height = '160px';
	pageScroll().prepend(headline);
}

When('the Owner taps the tab {string}', async (world: World, name: string) => {
	const from = tabs(world)
		.find((one) => one.getAttribute('aria-selected') === 'true')!
		.textContent.trim();
	await renderOnLongPage(world, from);
	const left = { [from]: 600, [name]: 300 };
	world.left = left;
	await scrollPageTo(left[from]);
	await tapTab(world, name);
	expect(Math.round(pageScroll().scrollTop)).toBe(left[from]);
	await scrollPageTo(left[name]);
	await tapTab(world, from);
	await expect.poll(() => Math.round(pageScroll().scrollTop)).toBe(left[from]);
	await tapTab(world, name);
});

When('the Owner presses Tab, then the right arrow key', async (world: World) => {
	await tabInto(world);
	await userEvent.keyboard('{ArrowRight}');
});

When('the Owner presses Tab, then the left arrow key', async (world: World) => {
	await tabInto(world);
	await userEvent.keyboard('{ArrowLeft}');
});

When('the tab {string} is chosen', async (world: World, name: string) => {
	await world.screen.rerender({ selected: idOf(world, name) });
});

Then('{string} is the only chosen tab', async (world: World, name: string) => {
	await expect.element(tab(world, name)).toHaveAttribute('aria-selected', 'true');
	const chosen = tabs(world).filter((one) => one.getAttribute('aria-selected') === 'true');
	expect(chosen.map((one) => one.textContent?.trim())).toEqual([name]);
});

Then('the view under the tabs is the view of {string}', async (world: World, name: string) => {
	const view = world.screen.getByRole('tabpanel', { name, exact: true });
	await expect.element(view).toBeVisible();
	if (world.left) {
		await expect.poll(() => Math.round(pageScroll().scrollTop)).toBe(world.left[name]);
		await scrollPageTo(0);
	}
	expect(view.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(
		tablist(world).element().getBoundingClientRect().bottom
	);
});

Then(
	'the tab {string} is in accent with an accent indicator under its label',
	(world: World, name: string) => {
		const element = tab(world, name).element();
		const indicator = indicatorOf(element);
		expect(getComputedStyle(element).color).toBe(colourOfToken('--accent'));
		expect(indicator.content).not.toBe('none');
		expect(indicator.backgroundColor).toBe(colourOfToken('--accent'));
		expect(indicator.bottom).toBe('0px');
	}
);

Then('the tab {string} is muted with no indicator', (world: World, name: string) => {
	const element = tab(world, name).element();
	expect(getComputedStyle(element).color).toBe(colourOfToken('--muted'));
	expect(indicatorOf(element).content).toBe('none');
});

Then('the tab {string} has the focus', async (world: World, name: string) => {
	await expect.element(tab(world, name)).toHaveFocus();
});

Then('only the tab {string} is in the Tab order', (world: World, name: string) => {
	const inOrder = tabs(world).filter((one) => (one as HTMLElement).tabIndex >= 0);
	expect(inOrder.map((one) => one.textContent?.trim())).toEqual([name]);
});

Then('the tabs scroll sideways', (world: World) => {
	const list = tablist(world).element();
	expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
	expect(['auto', 'scroll']).toContain(getComputedStyle(list).overflowX);
});

Then('the tab {string} is fully on the screen', async (world: World, name: string) => {
	await expect.poll(() => fullyOnScreen(tab(world, name).element())).toBe(true);
});
