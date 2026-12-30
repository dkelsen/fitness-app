import { createRawSnippet } from 'svelte';
import { render, type RenderResult } from 'vitest-browser-svelte';
import type AppShell from '../components/AppShell.svelte';
import Tabs from '../components/Tabs.svelte';

export interface TabsWorld {
	screen: RenderResult<typeof Tabs> | RenderResult<typeof Tabs, typeof AppShell>;
	label: string;
	tabs: { id: string; label: string }[];
}

export const tablist = (world: TabsWorld) =>
	world.screen.getByRole('tablist', { name: world.label });
export const tab = (world: TabsWorld, name: string) =>
	tablist(world).getByRole('tab', { name, exact: true });
export const tabs = (world: TabsWorld) => tablist(world).getByRole('tab').elements();
export const idOf = (world: TabsWorld, name: string) =>
	world.tabs.find((one) => one.label === name)!.id;

export async function renderTabs(
	world: TabsWorld,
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
