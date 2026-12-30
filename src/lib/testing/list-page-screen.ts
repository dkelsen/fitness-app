import type { Component } from 'svelte';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '../components/AppShell.svelte';
import AllPage from '../../routes/exercises/all/+page.svelte';
import { twoFrames } from './measure.js';
import { page as router } from './fake-router.svelte.js';

export interface ListPageWorld {
	search: RenderResult<Component, typeof AppShell>;
	screen: RenderResult<Component, typeof AppShell>;
	startUrl: string;
}

export const HINT = 'Search Exercises';
export const searchBar = (world: ListPageWorld) =>
	world.search.getByRole('button', { name: HINT, exact: true });
export const searchView = (world: ListPageWorld) =>
	world.search.getByRole('dialog', { name: HINT, exact: true });
export const searchField = (world: ListPageWorld) =>
	searchView(world).getByRole('searchbox', { name: HINT });

export async function openPage(world: ListPageWorld, screen: Component) {
	world.startUrl = router.url.href;
	world.search = await render(screen, {}, { wrapper: AppShell });
	world.screen = world.search;
	await expect.element(searchBar(world)).toBeVisible();
}

export async function searchFor(world: ListPageWorld, text: string) {
	await searchBar(world).click();
	await userEvent.keyboard(text);
}

export const fabNamed = (world: ListPageWorld, name: string) =>
	world.screen.getByRole('button', { name, exact: true });

export const groupLink = (world: ListPageWorld, group: string) =>
	world.screen.getByRole('link', { name: new RegExp(`^${group} \\d+$`) });

export async function countColour(world: ListPageWorld, name: string) {
	const link = groupLink(world, name);
	await expect.element(link).toBeVisible();
	const count = [...link.element().querySelectorAll('span')].at(-1)!;
	return getComputedStyle(count).color;
}

export const scroller = () => document.getElementById('page-scroll')!;

export const topAppBar = (world: ListPageWorld) =>
	world.screen.getByRole('main').element().querySelector('header')!;

export const topBarBottom = (world: ListPageWorld) =>
	topAppBar(world).getBoundingClientRect().bottom;

export async function scrollPageDown(world: ListPageWorld, px: number) {
	await expect.element(fabNamed(world, 'Add Exercise')).toBeVisible();
	const root = scroller();
	await expect
		.poll(() => root.scrollHeight - root.clientHeight, { timeout: 1000 })
		.toBeGreaterThanOrEqual(px);
	root.scrollBy(0, px);
	expect(root.scrollTop).toBe(px);
	await twoFrames();
}

export async function scrollBy(px: number) {
	const steps = 8;
	for (let step = 0; step < steps; step++) {
		scroller().scrollTop += px / steps;
		scroller().dispatchEvent(new Event('scroll'));
		await twoFrames();
	}
}

export async function openAllList(world: ListPageWorld) {
	await openPage(world, AllPage);
	await expect.element(world.screen.getByRole('link').first()).toBeVisible();
	await expect.poll(() => scroller().scrollHeight - scroller().clientHeight).toBeGreaterThan(1000);
}

export async function expectSearchBarAway(world: ListPageWorld) {
	await expect
		.poll(() => searchBar(world).element().getBoundingClientRect().bottom)
		.toBeLessThanOrEqual(topBarBottom(world));
}

export async function expectSearchBarUnderTopBar(world: ListPageWorld) {
	await expect
		.poll(() => searchBar(world).element().getBoundingClientRect().top - topBarBottom(world))
		.toBeGreaterThanOrEqual(0);
	const gap = searchBar(world).element().getBoundingClientRect().top - topBarBottom(world);
	expect(gap).toBeLessThanOrEqual(16);
}

export async function expectBandBelowField(world: ListPageWorld, px: number) {
	const field = searchBar(world).element();
	const band = field.closest<HTMLElement>('.bar')!;
	await expect.poll(() => band.classList.contains('pinned')).toBe(true);
	expect(band.getBoundingClientRect().bottom - field.getBoundingClientRect().bottom).toBe(px);
}

export async function expectSearchBarExit(world: ListPageWorld, ms: number) {
	const bar = searchBar(world).element().closest<HTMLElement>('.bar')!;
	await expect.poll(() => bar.classList.contains('away')).toBe(true);
	const style = getComputedStyle(bar);
	expect(style.transitionDuration.split(', ')[0]).toBe(`${ms / 1000}s`);
	expect(style.transitionTimingFunction).toMatch(/^cubic-bezier\(0\.3, 0, 0\.8, 0\.15\)/);
}

export async function expectSearchFillsScreen(world: ListPageWorld) {
	await expect.element(searchView(world)).toBeVisible();
	const view = searchView(world).element().getBoundingClientRect();
	expect({ x: view.x, y: view.y, width: view.width, height: view.height }).toEqual({
		x: 0,
		y: 0,
		width: innerWidth,
		height: innerHeight
	});
}

export async function expectSearchReady(world: ListPageWorld, hint: string) {
	await expect.element(searchField(world)).toHaveFocus();
	await expect.element(searchField(world)).toHaveAttribute('placeholder', hint);
}
