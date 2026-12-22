import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { motionsStarted } from '#lib/testing/motion-recorder.js';
import { twoFrames } from '#lib/testing/measure.js';
import type { World } from './shell-stage.component.steps.js';

const tip = (text: string) => page.getByText(text, { exact: true });
const tipElement = (text: string) =>
	[...document.querySelectorAll<HTMLElement>('[data-tooltip]')].find(
		(element) => element.textContent?.trim() === text
	);

Given('the Owner typed {string} in search', async (_world: World, text: string) => {
	await userEvent.fill(page.getByRole('searchbox', { name: 'Search Exercises' }), text);
});

Given('a page with a FAB, with a full-screen dialog open', async (world: World) => {
	await page.viewport(412, 915);
	const { default: ShellStage } = await import('#lib/testing/ShellStage.svelte');
	const { render } = await import('vitest-browser-svelte');
	world.stage = await render(ShellStage, { dialog: true });
	await expect.element(page.getByRole('dialog', { name: 'Add Exercise' })).toBeVisible();
});

Then('search still says {string}', async (_world: World, text: string) => {
	await expect.element(page.getByRole('searchbox', { name: 'Search Exercises' })).toHaveValue(text);
});

Then('the full-screen dialog is still open', async () => {
	await expect.element(page.getByRole('dialog', { name: 'Add Exercise' })).toBeVisible();
});

Then('the snackbar still says {string}', async (_world: World, text: string) => {
	await new Promise((resolve) => setTimeout(resolve, 100));
	const message = document.querySelector('[role=status] [aria-label="Close message"]');
	expect(message?.closest('[role=status]')?.textContent).toContain(text);
});

Then('the tooltip {string} shows', async (_world: World, text: string) => {
	await expect.poll(() => tipElement(text)?.checkVisibility()).toBe(true);
});

const hoverUpdatedAfterLayout = twoFrames;

Then('no tooltip says {string}', async (_world: World, text: string) => {
	await hoverUpdatedAfterLayout();
	await expect.poll(() => tipElement(text)).toBeUndefined();
});

Then('the tooltip {string} grew down from its button', async (_world: World, text: string) => {
	await expect.element(tip(text)).toBeVisible();
	const element = tipElement(text)!;
	const frames = motionsStarted(({ target }) => target === element).flatMap(
		(motion) => motion.frames
	);
	expect(frames.map((frame) => frame.clipPath)).toContain('inset(0px 0px 100%)');
	const button = page.getByRole('button', { name: text, exact: true }).element();
	expect(element.getBoundingClientRect().top).toBeGreaterThan(
		button.getBoundingClientRect().bottom
	);
});

Then(
	'the tooltip {string} leaves with a {int} ms exit',
	async (_world: World, text: string, ms: number) => {
		const exits = () =>
			motionsStarted(
				({ target, ms: length }) =>
					length === ms && target.matches('[data-tooltip]') && target.textContent?.trim() === text
			);
		await expect.poll(() => exits().length, { timeout: 3000, interval: 10 }).toBeGreaterThan(0);
		await expect.poll(() => exits()[0].target.isConnected).toBe(false);
	}
);

When('the Owner clicks {string} with a mouse', async (_world: World, label: string) => {
	const button = page.getByRole('button', { name: label, exact: true });
	await userEvent.hover(button);
	await expect.poll(() => tipElement(label)?.checkVisibility()).toBe(true);
	await userEvent.click(button);
});

Then('the {string} dialog shows', async (_world: World, name: string) => {
	await expect.element(page.getByRole('dialog', { name, exact: true })).toBeVisible();
});

Given('a long page with a FAB', async () => {
	await page.viewport(412, 915);
	const { default: ShellStage } = await import('#lib/testing/ShellStage.svelte');
	const { default: AppShell } = await import('./AppShell.svelte');
	const { render } = await import('vitest-browser-svelte');
	await render(ShellStage, {}, { wrapper: AppShell });
	const filler = document.createElement('div');
	filler.style.height = '3000px';
	document.querySelector('#page-scroll main')!.append(filler);
});

When('the Owner tabs to {string}', async (_world: World, label: string) => {
	const button = page.getByRole('button', { name: label, exact: true }).element();
	for (let step = 0; step < 20 && document.activeElement !== button; step++) await userEvent.tab();
	expect(document.activeElement).toBe(button);
});

When(
	'the {string} dialog opens over the full-screen dialog',
	async (_world: World, headline: string) => {
		const { openSheet } = await import('#lib/navigation/navigation.js');
		await openSheet('discard');
		await expect.element(page.getByRole('alertdialog', { name: headline })).toBeVisible();
	}
);

Then(
	'the tooltip {string} sits {int} px under its button',
	async (_world: World, text: string, gap: number) => {
		const button = page.getByRole('button', { name: text, exact: true }).element();
		const moving = () =>
			document
				.getAnimations()
				.some((motion) => (motion.effect as KeyframeEffect | null)?.target?.contains(button));
		await expect.poll(moving).toBe(false);
		const tipBox = tipElement(text)!.getBoundingClientRect();
		const buttonBox = button.getBoundingClientRect();
		expect(tipBox.top - buttonBox.bottom).toBeCloseTo(gap, 0);
		expect(tipBox.left).toBeLessThan(buttonBox.right);
		expect(tipBox.right).toBeGreaterThan(buttonBox.left);
	}
);
