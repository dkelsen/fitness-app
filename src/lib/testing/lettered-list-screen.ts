import type { Component } from 'svelte';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';
import GroupPage from '../../routes/exercises/[group=muscleGroup]/+page.svelte';
import { openPage, type ListPageWorld } from './list-page-screen.js';
import { page as router, resetRouter } from './fake-router.svelte.js';
import { boxOf, twoFrames } from './measure.js';

export const scroller = () => document.getElementById('page-scroll')!;
export const section = (letter: string) => page.getByRole('region', { name: letter, exact: true });
export const header = (letter: string) => section(letter).element().firstElementChild!;
export const topAppBar = () => page.getByRole('main').element().querySelector('header')!;
export const searchBar = () =>
	page.getByRole('button', { name: 'Search Exercises', exact: true }).element();
export const searchSlot = () => searchBar().parentElement!;

export async function openGroupPage(world: ListPageWorld, group: string) {
	await resetRouter(`/exercises/${group}`);
	router.params = { group };
	await openPage(world, GroupPage as Component);
}

export async function scrollToMiddleOf(letter: string) {
	await expect.element(section(letter)).toBeVisible();
	const box = boxOf(section(letter).element());
	scroller().scrollTop += box.top + box.height / 2 - boxOf(topAppBar()).bottom;
	await twoFrames();
}

export async function scrollUpALittle() {
	scroller().scrollTop -= 40;
	await twoFrames();
}

export async function expectHeaderUnderTopBar(letter: string) {
	await expect
		.poll(() => Math.round(boxOf(header(letter)).top - boxOf(topAppBar()).bottom))
		.toBe(0);
}

export function expectHeaderOnTop(letter: string) {
	const box = boxOf(header(letter));
	const onTop = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
	expect(header(letter).contains(onTop)).toBe(true);
}

export async function expectHeaderUnderSearchBar(letter: string) {
	await expect
		.poll(() => Math.round(boxOf(header(letter)).top - boxOf(searchSlot()).bottom))
		.toBe(0);
}

export function expectSearchBarOnTop() {
	const box = boxOf(searchBar());
	const onTop = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
	expect(searchBar().contains(onTop)).toBe(true);
}

export const thumb = () => document.querySelector<HTMLElement>('.fast-scroll .thumb');
export const shownThumb = () => {
	const element = thumb();
	return element && getComputedStyle(element.parentElement!).opacity !== '0' ? element : null;
};

export async function expectWideThumbAtEdge() {
	await expect.poll(shownThumb).not.toBeNull();
	const box = boxOf(thumb()!);
	expect(box.width).toBeGreaterThanOrEqual(48);
	expect(box.height).toBeGreaterThanOrEqual(48);
	expect(Math.round(box.right)).toBe(document.documentElement.clientWidth);
}

export async function expectThumbGone() {
	await expect.poll(shownThumb, { timeout: 3000 }).toBeNull();
}

export async function dragThumbToBottom() {
	await expect.poll(shownThumb).not.toBeNull();
	await commands.dragAndHold(page.elementLocator(thumb()!).selector, innerHeight);
}

export async function pressAndHoldThumb() {
	await expect.poll(shownThumb).not.toBeNull();
	await commands.pressDown(page.elementLocator(thumb()!).selector);
	return performance.now();
}

export async function liftFromThumb(pressedAt: number) {
	const held = performance.now() - pressedAt;
	await new Promise((resolve) => setTimeout(resolve, Math.max(0, 600 - held)));
	await commands.pressUp();
}

const letterFade = () => {
	const bubble = document.querySelector('.fast-scroll .bubble');
	if (!bubble) return null;
	const style = getComputedStyle(bubble);
	return {
		property: style.transitionProperty,
		duration: style.transitionDuration,
		curve: style.transitionTimingFunction,
		opacity: Math.round(Number(style.opacity))
	};
};

export async function expectLetterFade(way: string, curve: string, fullMotion: boolean) {
	const opacity = way === 'in' ? 1 : 0;
	const fullMotionTime = fullMotion ? { duration: '0.15s' } : {};
	await expect
		.poll(letterFade)
		.toMatchObject({ property: 'opacity', curve, opacity, ...fullMotionTime });
}

const shownBubble = () => {
	const bubble = document.querySelector<HTMLElement>('.fast-scroll .bubble');
	return bubble?.textContent?.trim() && getComputedStyle(bubble).opacity !== '0' ? bubble : null;
};

export async function expectLongNameFitsBubble() {
	await expect.poll(shownBubble).not.toBeNull();
	const bubble = shownBubble()!;
	expect(bubble.textContent.trim().length).toBeGreaterThan(1);
	expect(Math.round(boxOf(bubble).height)).toBe(56);
	expect(bubble.scrollWidth).toBeLessThanOrEqual(bubble.clientWidth);
	expect(boxOf(bubble).left).toBeGreaterThanOrEqual(0);
	await commands.pressUp();
}

export async function expectThumbLetter(letter: string) {
	await expect.poll(() => shownBubble()?.textContent?.trim()).toBe(letter);
	await commands.pressUp();
}

export async function expectSquareBubble() {
	await expect.poll(shownBubble).not.toBeNull();
	const box = boxOf(shownBubble()!);
	expect([Math.round(box.width), Math.round(box.height)]).toEqual([56, 56]);
	await commands.pressUp();
}
