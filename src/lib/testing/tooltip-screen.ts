import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { boxOf } from './measure.js';
import { motionsStarted } from './motion-recorder.js';
import { motionsMoving } from '../components/tooltip.svelte.js';

export const tipElement = (text: string) =>
	[...document.querySelectorAll<HTMLElement>('[data-tooltip]')].find(
		(element) => element.textContent?.trim() === text
	);

export async function tabToAndPress(name: string, key: string) {
	const target = page.getByRole('button', { name }).element();
	for (let tabs = 0; tabs < 30 && document.activeElement !== target; tabs++) {
		await userEvent.keyboard('{Tab}');
	}
	expect(document.activeElement).toBe(target);
	await userEvent.keyboard(`{${key}}`);
}

export async function expectTipGrewDown(text: string) {
	await expect.element(page.getByText(text, { exact: true })).toBeVisible();
	const element = tipElement(text)!;
	const frames = motionsStarted(({ target }) => target === element).flatMap(
		(motion) => motion.frames
	);
	expect(frames.map((frame) => frame.clipPath)).toContain('inset(0px 0px 100%)');
	const button = page.getByRole('button', { name: text, exact: true }).element();
	expect(boxOf(element).top).toBeGreaterThan(boxOf(button).bottom);
}

export async function expectTipExit(text: string, ms: number) {
	const exits = () =>
		motionsStarted(
			({ target, ms: length }) =>
				length === ms && target.matches('[data-tooltip]') && target.textContent?.trim() === text
		);
	await expect.poll(() => exits().length, { timeout: 3000, interval: 10 }).toBeGreaterThan(0);
	await expect.poll(() => exits()[0].target.isConnected).toBe(false);
}

export async function expectTipUnderButton(text: string, gap: number) {
	const button = page.getByRole('button', { name: text, exact: true }).element();
	await expect.poll(() => motionsMoving(button)).toEqual([]);
	const tipBox = boxOf(tipElement(text)!);
	const buttonBox = boxOf(button);
	expect(tipBox.top - buttonBox.bottom).toBeCloseTo(gap, 0);
	expect(tipBox.left).toBeLessThan(buttonBox.right);
	expect(tipBox.right).toBeGreaterThan(buttonBox.left);
}
